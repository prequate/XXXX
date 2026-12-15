// POST /api/pledge {name, email, org, role, country, pledges[], listed, updates, website} -> {ok, n, isNew} | 400 | 429 | 503
// GET  /api/pledge -> {n, wall:[{name, org}], updated}   (wall holds only signers who ticked "show my name")
import { getStore } from './_lib/store.js';
import { json, readJson, clientKey } from './_lib/http.js';
import { VOTE_LIMIT, VOTE_WINDOW } from './_lib/ballot.js';
import { validPledge, getPledges, pledgesReady } from './_lib/pledge.js';

const TTL = 15;
let cache = null;

async function summary(store, fresh) {
  if (!fresh && cache && cache.exp > Date.now()) return cache.v;
  const [n, wall] = await Promise.all([store.count(), store.wall(60)]);
  const v = { n, wall, updated: new Date().toISOString() };
  cache = { v, exp: Date.now() + TTL * 1000 };
  return v;
}

export async function GET() {
  const store = getPledges();
  if (!pledgesReady(process.env, store)) return json({ error: 'not_ready' }, 503);
  try {
    return json(await summary(store), 200, { 'cache-control': `public, max-age=0, s-maxage=${TTL}` });
  } catch {
    return json({ error: 'store_down' }, 503);
  }
}

export async function POST(request) {
  const b = await readJson(request, 3000);
  if (b && typeof b.website === 'string' && b.website) return json({ ok: true, n: null, isNew: true }); // honeypot: bots fill hidden fields
  const rec = validPledge(b);
  if (!rec) return json({ error: 'invalid_input' }, 400);
  const store = getPledges();
  if (!pledgesReady(process.env, store)) return json({ error: 'not_ready' }, 503);
  try {
    const wait = await getStore().rateLimit('pledge:' + clientKey(request), VOTE_LIMIT, VOTE_WINDOW);
    if (wait) return json({ error: 'rate_limited', retryAfter: wait }, 429, { 'retry-after': String(wait) });
    const { isNew } = await store.save({ ...rec, signedAt: new Date().toISOString() });
    const { n } = await summary(store, true);
    return json({ ok: true, n, isNew });
  } catch {
    return json({ error: 'store_down' }, 503);
  }
}
