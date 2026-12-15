// Ballot vocabulary and validation, exactly per tasks/contract.md.
import { createHash } from 'node:crypto';

export const OPTIONS = { '1a': ['yes', 'no', 'unsure'], '1b': ['yes', 'no', 'unsure'], 2: ['yes', 'no', 'unsure'], 3: ['nren', 'trust', 'isoc'], 4: ['yes', 'no', 'unsure'] };
export const QUESTIONS = ['1a', '1b', '2', '3', '4', '5'];
export const ROLES = ['site_owner', 'ai_company', 'platform', 'government', 'civil_society', 'academia', 'technical', 'other'];
export const REGIONS = ['africa', 'south_asia', 'east_se_asia', 'latam', 'mena', 'europe', 'north_america', 'oceania', 'other'];
export const CHOICES = ['allow_all', 'block_training', 'block_all'];
export const PRETICKED = { A: 'allow_all', B: 'block_training' };
export const WITHHOLD_UNDER = 5;
// A whole room may share one IP (conference wifi): ~100 people x 6 questions in a few minutes.
export const VOTE_LIMIT = 300, VOTE_WINDOW = 60;

const TOKEN = /^[A-Za-z0-9_-]{8,64}$/;
const ROOM = /^[A-Z0-9]{0,8}$/;
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/; // Postgres text rejects NUL; no control chars in stored text

export const validToken = (t) => typeof t === 'string' && TOKEN.test(t);
const validRoom = (r) => r === undefined || r === null || (typeof r === 'string' && ROOM.test(r));

// Token is a random browser id; hashed so the store never holds it.
export const onceKey = (kind, token, q = '') => createHash('sha256').update(`lastclick:${kind}:${token}:${q}`).digest('hex');

export function validVote(b) {
  if (!validToken(b.token) || !QUESTIONS.includes(b.q) || !ROLES.includes(b.role) || !REGIONS.includes(b.region) || !validRoom(b.room)) return false;
  if (b.q === '5') return typeof b.v === 'string' && b.v.trim().length > 0 && [...b.v].length <= 280 && !CONTROL.test(b.v);
  return OPTIONS[b.q].includes(b.v);
}

export function validGame(b) {
  return validToken(b.token) && CHOICES.includes(b.choice) && (b.arm === 'A' || b.arm === 'B') && validRoom(b.room);
}

// Deterministic per token, so a reload shows the same pre-ticked box without storing anything.
export const armFor = (token) => (createHash('sha256').update(`lastclick:arm:${token}`).digest()[0] & 1 ? 'B' : 'A');

const cell = (n) => (n > 0 && n < WITHHOLD_UNDER ? null : n);

export function shapeTally(rows) {
  const get = (k, f) => rows.find((r) => r.k === k && r.field === f)?.n || 0;
  const vote = Object.fromEntries(Object.entries(OPTIONS).map(([q, opts]) => [q, Object.fromEntries(opts.map((o) => [o, cell(get(`v:${q}`, o))]))]));
  const game = Object.fromEntries(['A', 'B'].map((a) => [a, { kept: cell(get(`g:${a}`, 'kept')), changed: cell(get(`g:${a}`, 'changed')) }]));
  const cells = [...Object.values(vote), ...Object.values(game)].flatMap(Object.values);
  return { vote, game, n: get('n', 'votes'), withheld: cells.includes(null), updated: new Date().toISOString() };
}
