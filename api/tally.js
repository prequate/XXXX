// GET /api/tally?room= -> {vote, game, n, withheld, updated}; cells 1-4 withheld as null; Q5 text never returned.
import { getStore } from './_lib/store.js';
import { json } from './_lib/http.js';
import { shapeTally } from './_lib/ballot.js';

const TTL = 5;

export async function GET(request) {
  const room = new URL(request.url).searchParams.get('room') || '';
  if (!/^[A-Z0-9]{0,8}$/.test(room)) return json({ error: 'invalid_input' }, 400);
  const scope = room || '*';
  const store = getStore();
  try {
    let t = await store.cacheGet('tally:' + scope);
    if (!t) {
      t = shapeTally(await store.counters(scope));
      await store.cacheSet('tally:' + scope, t, TTL);
    }
    return json(t, 200, { 'cache-control': `public, max-age=0, s-maxage=${TTL}` });
  } catch {
    return json({ error: 'store_down' }, 503);
  }
}
