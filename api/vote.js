// POST /api/vote {token, q, v, role, region, room} -> {ok:true} | 400 | 409 | 429 | 503
import { getStore } from './_lib/store.js';
import { json, readJson, clientKey, today } from './_lib/http.js';
import { validVote, onceKey, VOTE_LIMIT, VOTE_WINDOW } from './_lib/ballot.js';

export async function POST(request) {
  const b = await readJson(request, 2000);
  if (!b || !validVote(b)) return json({ error: 'invalid_input' }, 400);
  const store = getStore();
  try {
    const wait = await store.rateLimit('vote:' + clientKey(request), VOTE_LIMIT, VOTE_WINDOW);
    if (wait) return json({ error: 'rate_limited', retryAfter: wait }, 429, { 'retry-after': String(wait) });
    const ok = await store.castVote(onceKey('vote', b.token, b.q), {
      day: today(), q: b.q, v: b.q === '5' ? b.v.trim() : b.v, role: b.role, region: b.region, room: b.room || '',
    });
    return ok ? json({ ok: true }) : json({ error: 'duplicate' }, 409);
  } catch {
    return json({ error: 'store_down' }, 503);
  }
}
