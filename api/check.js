// POST /api/check {domain} | {text} -> classification of a robots.txt (see tasks/contract.md).
// Pasted text is parsed and discarded; fetched files live only in a 1 h per-instance cache.
import { getStore } from './_lib/store.js';
import { json, readJson, clientKey, saltedKey } from './_lib/http.js';
import { classify, decode } from './_lib/robots.js';
import { validateHost, fetchRobots, GuardError, MAX_BYTES } from './_lib/guard.js';

export const CLIENT_LIMIT = 30, CLIENT_WINDOW = 600; // checks per client per 10 min
export const HOST_LIMIT = 10, HOST_WINDOW = 3600; // uncached fetches per target host per hour
const CACHE_S = 3600;
const STATUS = { invalid_input: 400, no_robots: 422, html_returned: 422, too_large: 422, refused: 502, timeout: 504 };
const CHALLENGE = /just a moment|captcha|cf-chl|challenge-platform|attention required/;

const fail = (code, status) => ({ code: STATUS[code], body: status === undefined ? { error: code } : { error: code, status } });

function result(text, extra) {
  const { hash, ...c } = classify(text); // hash is internal (lookup key only)
  return { code: 200, body: { ...extra, ...c, text } };
}

async function fetched(host) {
  try {
    const r = await fetchRobots(host);
    const text = decode(r.bytes);
    const head = text.slice(0, 2000).toLowerCase();
    if (head.includes('<html')) return CHALLENGE.test(text.slice(0, 20000).toLowerCase()) ? fail('refused', 200) : fail('html_returned', 200);
    return result(text, { source: 'fetched', host, status: 200 });
  } catch (e) {
    if (e instanceof GuardError) return fail(e.code, e.code === 'timeout' || e.code === 'invalid_input' ? undefined : e.status);
    return fail('refused', 0);
  }
}

export async function POST(request) {
  const b = await readJson(request, MAX_BYTES * 2);
  if (!b || (typeof b.text !== 'string' && typeof b.domain !== 'string')) return json({ error: 'invalid_input' }, 400);
  const store = getStore();
  const limited = (wait) => json({ error: 'rate_limited', retryAfter: wait }, 429, { 'retry-after': String(wait) });
  try {
    const wait = await store.rateLimit('chk:' + clientKey(request), CLIENT_LIMIT, CLIENT_WINDOW);
    if (wait) return limited(wait);

    if (typeof b.text === 'string') {
      if (Buffer.byteLength(b.text, 'utf8') > MAX_BYTES) return json({ error: 'too_large', status: null }, 422);
      if (!b.text.trim()) return json({ error: 'invalid_input' }, 400);
      const r = result(b.text, { source: 'pasted', host: null, status: null });
      return json(r.body, r.code);
    }

    let host;
    try { host = validateHost(b.domain); } catch { return json({ error: 'invalid_input' }, 400); }
    const key = 'chk:' + saltedKey('host:' + host);
    let r = await store.cacheGet(key);
    if (!r) {
      const hostWait = await store.rateLimit('host:' + saltedKey('host:' + host), HOST_LIMIT, HOST_WINDOW);
      if (hostWait) return limited(hostWait);
      r = await fetched(host);
      if (r.body.error !== 'timeout') await store.cacheSet(key, r, CACHE_S);
    }
    return json(r.body, r.code);
  } catch {
    return json({ error: 'store_down' }, 503); // rate limits fail closed: the fetcher never runs unmetered
  }
}
