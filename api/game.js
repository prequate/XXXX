// GET /api/game?token= -> {arm, preticked}; POST /api/game {token, arm, choice, room?} -> {ok:true} | 400 | 409 | 429 | 503
import { getStore } from './_lib/store.js';
import { json, readJson, clientKey, today } from './_lib/http.js';
import { validGame, validToken, armFor, onceKey, PRETICKED, VOTE_LIMIT, VOTE_WINDOW } from './_lib/ballot.js';

export async function GET(request) {
  const token = new URL(request.url).searchParams.get('token');
  if (!validToken(token)) return json({ error: 'invalid_input' }, 400);
  const arm = armFor(token);
  return json({ arm, preticked: PRETICKED[arm] });
}

export async function POST(request) {
  const b = await readJson(request, 1000);
  if (!b || !validGame(b)) return json({ error: 'invalid_input' }, 400);
  const store = getStore();
  try {
    const wait = await store.rateLimit('game:' + clientKey(request), VOTE_LIMIT, VOTE_WINDOW);
    if (wait) return json({ error: 'rate_limited', retryAfter: wait }, 429, { 'retry-after': String(wait) });
    const ok = await store.castGame(onceKey('game', b.token), { day: today(), arm: b.arm, choice: b.choice, room: b.room || '' });
    return ok ? json({ ok: true }) : json({ error: 'duplicate' }, 409);
  } catch {
    return json({ error: 'store_down' }, 503);
  }
}
