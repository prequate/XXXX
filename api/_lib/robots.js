// robots.txt classifier: JS port of runs/7-parser-check/parser_fixed.py (BOM strip, exact product token,
// RFC 9309 groups) with the hash from parser_original.py's norm() kept unchanged, as the paper used it.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const TRAIN8 = ['gptbot', 'claudebot', 'anthropic-ai', 'ccbot', 'google-extended', 'bytespider', 'meta-externalagent', 'applebot-extended'];
export const SEARCH = ['oai-searchbot', 'chatgpt-user', 'perplexitybot', 'perplexity-user', 'claude-searchbot', 'claude-user'];
export const RETIRED = ['anthropic-ai', 'claude-web'];
export const SAMPLE = 152443;
export const MARKERS = ['cloudflare managed', 'content-signal:', 'yoast', 'rank math'];

const SHARED = JSON.parse(readFileSync(new URL('../../data/nov-shared-files.json', import.meta.url), 'utf8')).h;

// Python str.splitlines() and str.strip() semantics (JS split/trim differ on \x1c-\x1f, \x85 and \ufeff).
const LINE_BREAK = /\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/;
const WS = '[\\t\\n\\v\\f\\r \\x1c-\\x1f\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000]';
const STRIP = new RegExp(`^${WS}+|${WS}+$`, 'g');
const pyStrip = (s) => s.replace(STRIP, '');
const splitLines = (s) => s.split(LINE_BREAK);
const stripBom = (s) => s.replace(/^\ufeff+/, '');

// Census decoded bytes with utf-8 'ignore'. shortcut: drops genuine U+FFFD too; exact enough for robots.txt.
export const decode = (bytes) => new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes).replace(/\ufffd/g, '');

export const ptok = (u) => (u.toLowerCase().match(/^[a-z0-9_-]+/) || [''])[0];

export function groups(body) {
  const gs = [];
  let cur = null, seenRule = false;
  for (const raw of splitLines(stripBom(body))) {
    const line = pyStrip(raw.split('#')[0]);
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = pyStrip(line.slice(0, i)).toLowerCase(), v = pyStrip(line.slice(i + 1));
    if (k === 'user-agent') {
      if (cur === null || seenRule) { cur = { ua: [], rules: [] }; gs.push(cur); seenRule = false; }
      cur.ua.push(v.toLowerCase());
    } else if ((k === 'allow' || k === 'disallow') && cur !== null) {
      cur.rules.push([k, v]); seenRule = true;
    }
  }
  return gs;
}

export function fullBlock(rules) {
  const dis = rules.some(([k, v]) => k === 'disallow' && (v === '/' || v === '/*'));
  const al = rules.some(([k, v]) => k === 'allow' && (v === '/' || v === '/*' || v === '/$'));
  return dis && !al;
}

export function effBlock(gs, token) {
  let m = gs.filter((g) => g.ua.some((u) => ptok(u) === token));
  const explicit = m.length > 0;
  if (!explicit) m = gs.filter((g) => g.ua.includes('*'));
  return [fullBlock(m.flatMap((g) => g.rules)), explicit];
}

// parser_original.py norm(): no BOM strip, on purpose (the published hashes were made this way).
export function norm(body) {
  return splitLines(body)
    .map((l) => pyStrip(l.split('#')[0]).toLowerCase())
    .filter((l) => l && !l.startsWith('sitemap:') && !l.startsWith('host:'))
    .join('\n');
}

export const hash12 = (body) => createHash('md5').update(norm(body), 'utf8').digest('hex').slice(0, 12);

export function lookalikes(body) {
  const out = [];
  splitLines(stripBom(body)).forEach((raw, i) => {
    const line = raw.split('#')[0];
    const c = line.indexOf(':');
    if (c < 0 || pyStrip(line.slice(0, c)).toLowerCase() !== 'user-agent') return;
    for (const ch of new Set(line.slice(c + 1))) {
      const cp = ch.codePointAt(0);
      if (cp > 0x7f) out.push({ line: i + 1, codepoint: 'U+' + cp.toString(16).toUpperCase().padStart(4, '0') });
    }
  });
  return out;
}

export function classify(body) {
  const gs = groups(body);
  const low = body.toLowerCase();
  const markers = MARKERS.filter((m) => low.includes(m));
  if (low.includes('wordpress') && low.includes('ai') && low.includes('managed')) markers.push('wordpress+ai+managed');
  const h = hash12(body);
  const twins = SHARED[h] ? SHARED[h][0] : 0;
  const cls = twins >= 10 ? 'template' : markers.length ? 'managed' : 'owner';
  const bots = [...TRAIN8.map((t) => [t, 'training']), ...SEARCH.map((t) => [t, 'search'])].map(([token, kind]) => {
    const [blocked, named] = effBlock(gs, token);
    return { token, kind, named, blocked };
  });
  return {
    cls, twins, sample: SAMPLE, hash: h, bots,
    retired: RETIRED.filter((t) => effBlock(gs, t)[1]),
    lookalikes: lookalikes(body),
    namedButNotBlocked: bots.filter((b) => b.named && !b.blocked).map((b) => b.token),
    markers,
  };
}
