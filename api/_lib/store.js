// One store behind the vote/game/tally/check functions. Backend chosen by env:
//   SUPABASE_URL + SUPABASE_SERVICE_KEY -> supabase (RPCs in db/lastclick.sql)
//   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN -> upstash (REST)
//   neither -> memory (tests, preview; per instance, lost on cold start)
// Interface (all async):
//   castVote(onceKey, {day,q,v,role,region,room}) -> true | false (duplicate)   ballot + counters + once, atomic per backend
//   castGame(onceKey, {day,arm,choice,room})      -> true | false (duplicate)
//   counters(scope)          -> [{k, field, n}]   scope '*' = all rooms, else a room code
//   rateLimit(key, limit, s) -> 0 if allowed, else seconds to wait
//   cacheGet(key) / cacheSet(key, value, s)       always per-instance memory, so checked domains never reach a remote store
const ONCE_TTL = 30 * 86400;

// Counter rows a ballot adds, for each scope it belongs to.
export function counterRows(kind, b) {
  const rows = kind === 'vote'
    ? [['n', 'votes'], ...(b.q === '5' ? [] : [[`v:${b.q}`, b.v]])]
    : [[`g:${b.arm}`, b.choice === (b.arm === 'A' ? 'allow_all' : 'block_training') ? 'kept' : 'changed']];
  const scopes = b.room ? ['*', b.room] : ['*'];
  return scopes.flatMap((scope) => rows.map(([k, field]) => ({ scope, k, field })));
}

function memoryCache() {
  const cache = new Map();
  return {
    async cacheGet(key) {
      const e = cache.get(key);
      if (!e || e.exp < Date.now()) { cache.delete(key); return undefined; }
      return e.value;
    },
    async cacheSet(key, value, s) {
      if (cache.size > 5000) cache.clear(); // shortcut: crude bound, fine for one event
      cache.set(key, { value, exp: Date.now() + s * 1000 });
    },
  };
}

export function memoryStore() {
  const once = new Map(), counts = new Map(), rl = new Map(), ballots = [];
  const take = (key) => {
    const exp = once.get(key);
    if (exp && exp > Date.now()) return false;
    once.set(key, Date.now() + ONCE_TTL * 1000);
    return true;
  };
  const cast = (kind) => async (key, b) => {
    if (!take(key)) return false;
    ballots.push({ kind, ...b, created_at: new Date().toISOString() });
    for (const r of counterRows(kind, b)) {
      const id = `${r.scope}\u0000${r.k}\u0000${r.field}`;
      counts.set(id, (counts.get(id) || 0) + 1);
    }
    return true;
  };
  return {
    backend: 'memory', ballots, ...memoryCache(),
    castVote: cast('vote'),
    castGame: cast('game'),
    async counters(scope) {
      const out = [];
      for (const [id, n] of counts) {
        const [s, k, field] = id.split('\u0000');
        if (s === scope) out.push({ k, field, n });
      }
      return out;
    },
    async rateLimit(key, limit, s) {
      const now = Date.now();
      let e = rl.get(key);
      if (!e || e.reset <= now) { e = { n: 0, reset: now + s * 1000 }; rl.set(key, e); }
      e.n++;
      return e.n > limit ? Math.ceil((e.reset - now) / 1000) : 0;
    },
  };
}

export function supabaseStore(url, key, fetchImpl = fetch) {
  async function rpc(fn, args) {
    const r = await fetchImpl(`${url.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    if (!r.ok) throw new Error(`supabase ${fn} ${r.status}`);
    return r.json();
  }
  return {
    backend: 'supabase', ...memoryCache(),
    castVote: async (k, b) => (await rpc('lastclick_vote', {
      p_key: k, p_day: b.day, p_q: b.q, p_v: b.v, p_role: b.role, p_region: b.region, p_room: b.room || '',
    })) === true,
    castGame: async (k, b) => (await rpc('lastclick_game', {
      p_key: k, p_day: b.day, p_arm: b.arm, p_choice: b.choice, p_room: b.room || '',
    })) === true,
    counters: async (scope) => (await rpc('lastclick_tally', { p_scope: scope })).map((r) => ({ k: r.k, field: r.field, n: Number(r.n) })),
    rateLimit: async (k, limit, s) => Number(await rpc('lastclick_rate', { p_key: k, p_limit: limit, p_window: s })),
  };
}

export function upstashStore(url, token, fetchImpl = fetch) {
  async function call(path, body) {
    const r = await fetchImpl(url.replace(/\/$/, '') + path, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`upstash ${r.status}`);
    const j = await r.json();
    const list = Array.isArray(j) ? j : [j];
    const bad = list.find((x) => x.error);
    if (bad) throw new Error(`upstash ${bad.error}`);
    return Array.isArray(j) ? j.map((x) => x.result) : j.result;
  }
  const cast = (kind) => async (k, b) => {
    if ((await call('', ['SET', `lc:once:${k}`, '1', 'NX', 'EX', String(ONCE_TTL)])) !== 'OK') return false;
    await call('/multi-exec', [
      ['RPUSH', 'lc:ballots', JSON.stringify({ kind, ...b, created_at: new Date().toISOString() })],
      ...counterRows(kind, b).map((r) => ['HINCRBY', `lc:t:${r.scope}`, `${r.k}|${r.field}`, '1']),
    ]);
    return true;
  };
  return {
    backend: 'upstash', ...memoryCache(),
    castVote: cast('vote'),
    castGame: cast('game'),
    async counters(scope) {
      const flat = (await call('', ['HGETALL', `lc:t:${scope}`])) || [];
      const out = [];
      for (let i = 0; i < flat.length; i += 2) {
        const [k, field] = flat[i].split('|');
        out.push({ k, field, n: Number(flat[i + 1]) });
      }
      return out;
    },
    async rateLimit(k, limit, s) {
      const [n, , ttl] = await call('/multi-exec', [['INCR', `lc:rl:${k}`], ['EXPIRE', `lc:rl:${k}`, String(s), 'NX'], ['TTL', `lc:rl:${k}`]]);
      return n > limit ? Math.max(1, Number(ttl)) : 0;
    },
  };
}

export function createStore(env = process.env, fetchImpl = fetch) {
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_KEY) return supabaseStore(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY, fetchImpl);
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) return upstashStore(env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN, fetchImpl);
  return memoryStore();
}

let instance;
export const getStore = () => (instance ||= createStore());
