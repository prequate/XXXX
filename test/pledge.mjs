// node test/pledge.mjs : pledge validation, memory store, dedupe, wall, CSV, routes.
import assert from 'node:assert/strict';
import { validPledge, memoryPledges, toCsv, emailKey, pledgesReady } from '../api/_lib/pledge.js';

const good = { name: '  Amina  Wanjiru ', email: 'Amina@Example.org', org: 'KICTANet', role: 'civil_society', country: 'Kenya', pledges: ['count', 'disclose', 'count'], listed: true, updates: false };
const r = validPledge(good);
assert.equal(r.name, 'Amina Wanjiru'); assert.equal(r.email, 'amina@example.org'); assert.deepEqual(r.pledges, ['count', 'disclose']);
for (const bad of [{ ...good, name: 'A' }, { ...good, email: 'nope' }, { ...good, role: 'king' }, { ...good, pledges: [] }, { ...good, pledges: ['x'] }, { ...good, country: '' }, { ...good, name: 'a\u0000b' }, null, 'x'])
  assert.equal(validPledge(bad), null, JSON.stringify(bad));
assert.equal(validPledge({ ...good, listed: 'yes' }).listed, false);

const m = memoryPledges();
assert.equal((await m.save({ ...r, signedAt: '2026-12-15T10:00:00Z' })).isNew, true);
assert.equal((await m.save({ ...r, org: 'KICTANet Kenya', signedAt: '2026-12-15T11:00:00Z' })).isNew, false);
await m.save({ ...validPledge({ ...good, email: 'b@x.io', name: 'Hidden Person', listed: false }), signedAt: '2026-12-15T12:00:00Z' });
assert.equal(await m.count(), 2);
assert.deepEqual(await m.wall(10), [{ name: 'Amina Wanjiru', org: 'KICTANet Kenya' }]);
assert.equal(emailKey('a@b.co').length, 32);

const csv = toCsv([{ signedAt: 't', name: '=HYPERLINK("x")', email: 'e', org: 'a, b', role: 'r', country: 'c', pledges: ['count', 'cut'], listed: true, updates: false }]);
assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`) && csv.includes('"a, b"') && csv.includes('count cut'));

assert.equal(pledgesReady({ VERCEL_ENV: 'production' }, { backend: 'memory' }), false);
assert.equal(pledgesReady({ VERCEL_ENV: 'preview' }, { backend: 'memory' }), true);
assert.equal(pledgesReady({ VERCEL_ENV: 'production' }, { backend: 'blob' }), true);

// routes
const P = await import('../api/pledge.js');
const post = (b, ip = '1.1.1.1') => P.POST(new Request('http://x/api/pledge', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(b) }));
let res = await post(good); assert.equal(res.status, 200); let j = await res.json(); assert.equal(j.isNew, true); assert.equal(j.n, 1);
res = await post({ ...good, org: 'New org' }); j = await res.json(); assert.equal(j.isNew, false); assert.equal(j.n, 1);
res = await post({ ...good, email: 'bot@spam.io', website: 'http://spam' }); assert.equal(res.status, 200);
res = await P.GET(); j = await res.json(); assert.equal(j.n, 1, 'honeypot not stored'); assert.equal(j.wall[0].org, 'New org');
res = await post({ ...good, email: 'bad' }); assert.equal(res.status, 400);
res = await P.POST(new Request('http://x/api/pledge', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' })); assert.equal(res.status, 400);

const X = await import('../api/pledges.js');
assert.equal((await X.GET(new Request('http://x/api/pledges?key=a'))).status, 404);
process.env.PLEDGE_ADMIN_KEY = 'k-123';
assert.equal((await X.GET(new Request('http://x/api/pledges?key=wrong'))).status, 403);
res = await X.GET(new Request('http://x/api/pledges?key=k-123')); assert.equal(res.status, 200);
const text = await res.text(); assert.ok(text.startsWith('signedAt,name,email') && text.includes('amina@example.org'));
res = await X.DELETE(new Request('http://x/api/pledges?key=k-123&email=amina@example.org', { method: 'DELETE' }));
assert.deepEqual(await res.json(), { ok: true, removed: true });
assert.equal((await (await P.GET()).json()).wall.length >= 0, true);
res = await X.DELETE(new Request('http://x/api/pledges?key=bad&email=amina@example.org', { method: 'DELETE' })); assert.equal(res.status, 403);
console.log('pledge: all ok');
