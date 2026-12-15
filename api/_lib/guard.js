// SSRF guard and fetcher for /api/check: bare hostname in, https://{host}/robots.txt out, vetted IP only.
import net from 'node:net';
import dns from 'node:dns';
import https from 'node:https';
import { domainToASCII } from 'node:url';

export const UA = 'LastClickCitizenScience/0.1 (+https://lastclick.builtatprequate.com; robots.txt only)';
export const MAX_BYTES = 500_000;
export const TIMEOUT_MS = 5_000;
export const MAX_REDIRECTS = 3;

export class GuardError extends Error {
  constructor(code, status) { super(code); this.code = code; this.status = status; }
}

const BLOCK = new net.BlockList();
for (const [a, p] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]]) BLOCK.addSubnet(a, p, 'ipv4');
// IPv4-mapped (::ffff:a.b.c.d) is matched against the IPv4 list by BlockList itself (checked in test/ssrf.mjs).
for (const [a, p] of [['::', 128], ['::1', 128], ['64:ff9b::', 96], ['64:ff9b:1::', 48], ['100::', 64], ['2001::', 23],
  ['2001:db8::', 32], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8]]) BLOCK.addSubnet(a, p, 'ipv6');

export function isPublicIP(addr) {
  const v = net.isIP(addr);
  if (!v) return false;
  return !BLOCK.check(addr, v === 4 ? 'ipv4' : 'ipv6');
}

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

// Returns the ASCII hostname or throws invalid_input. Accepts only a bare hostname (optional trailing dot).
export function validateHost(input) {
  if (typeof input !== 'string') throw new GuardError('invalid_input');
  let h = input.trim().toLowerCase();
  if (!h || h.length > 253 || /[^\p{L}\p{N}.-]/u.test(h)) throw new GuardError('invalid_input'); // no scheme, path, port, userinfo, brackets, spaces
  h = h.replace(/\.$/, '');
  h = domainToASCII(h);
  if (!h || net.isIP(h)) throw new GuardError('invalid_input');
  const labels = h.split('.');
  if (labels.length < 2 || !labels.every((l) => LABEL.test(l))) throw new GuardError('invalid_input');
  const tld = labels[labels.length - 1];
  // WHATWG/inet_aton read a numeric or 0x last label as an IPv4 address (2130706433, 0x7f.1, 0177.0.0.1); no real TLD is numeric.
  if (/^(\d+|0x[0-9a-f]*)$/.test(tld)) throw new GuardError('invalid_input');
  if (tld === 'localhost' || tld === 'local' || tld === 'internal' || tld === 'arpa' || h.endsWith('.home.arpa')) throw new GuardError('invalid_input');
  return h;
}

// Resolve and require every address to be public; returns the address to connect to.
export async function vetHost(host, lookup = dns.promises.lookup) {
  let addrs;
  try { addrs = await lookup(host, { all: true, verbatim: true }); } catch { throw new GuardError('no_robots', 0); }
  if (!addrs.length) throw new GuardError('no_robots', 0);
  if (!addrs.every((a) => isPublicIP(a.address))) throw new GuardError('refused', 0);
  return addrs[0];
}

// A redirect target must be https, default port, no userinfo, same fixed path, a valid public host.
export async function vetRedirect(location, base, lookup) {
  let u;
  try { u = new URL(location, base); } catch { throw new GuardError('refused', 0); }
  if (u.protocol !== 'https:' || u.username || u.password || u.port || u.pathname !== '/robots.txt' || u.search) {
    throw new GuardError('refused', 0);
  }
  let host;
  try { host = validateHost(u.hostname); } catch { throw new GuardError('refused', 0); }
  return { host, addr: await vetHost(host, lookup) };
}

function getOnce(host, addr, signal) {
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: host, path: '/robots.txt', method: 'GET', signal, agent: false,
      headers: { 'User-Agent': UA, Accept: 'text/plain, */*;q=0.5', 'Accept-Encoding': 'identity' },
      // Connect to the vetted address only; hostname still drives SNI, Host and certificate checks.
      lookup: (_h, opts, cb) => (opts && opts.all ? cb(null, [addr]) : cb(null, addr.address, addr.family)),
    }, (res) => {
      if (Number(res.headers['content-length']) > MAX_BYTES) { res.destroy(); return reject(new GuardError('too_large', res.statusCode)); }
      const chunks = [];
      let n = 0;
      res.on('data', (c) => {
        n += c.length;
        if (n > MAX_BYTES) { res.destroy(); reject(new GuardError('too_large', res.statusCode)); } else chunks.push(c);
      });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('error', (e) => reject(signal.aborted ? new GuardError('timeout') : e));
    req.end();
  });
}

// Fetch robots.txt for a validated host. Returns { host, status, bytes } for a 200, throws GuardError otherwise.
export async function fetchRobots(input, { lookup } = {}) {
  let host = validateHost(input);
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  const timeout = new Promise((_, rej) => ac.signal.addEventListener('abort', () => rej(new GuardError('timeout'))));
  try {
    return await Promise.race([timeout, (async () => {
      let addr = await vetHost(host, lookup);
      for (let hop = 0; ; hop++) {
        let r;
        try { r = await getOnce(host, addr, ac.signal); } catch (e) {
          if (e instanceof GuardError) throw e;
          throw new GuardError('refused', 0); // TLS, reset, refused connection
        }
        if (r.status >= 300 && r.status < 400 && r.headers.location) {
          if (hop >= MAX_REDIRECTS) throw new GuardError('refused', r.status);
          ({ host, addr } = await vetRedirect(r.headers.location, `https://${host}/robots.txt`, lookup));
          continue;
        }
        if (r.status === 200) return { host, status: 200, bytes: r.body };
        if ([401, 403, 418, 429].includes(r.status) || r.status >= 500) throw new GuardError('refused', r.status);
        throw new GuardError('no_robots', r.status);
      }
    })()]);
  } finally {
    clearTimeout(timer);
  }
}
