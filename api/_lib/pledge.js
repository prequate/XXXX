// Compact pledge: validation and storage.
// Store chosen by env: BLOB_READ_WRITE_TOKEN -> Vercel Blob (private store), else memory (tests, local preview).
// One private blob per signer, keyed by a hash of the email, so signing twice updates the entry instead of adding one.
// The public wall is a second set of empty blobs whose pathnames carry only what the signer agreed to show.
import { createHash } from 'node:crypto';
import { ROLES } from './ballot.js';

export const PLEDGES = ['count', 'cut', 'commit', 'disclose'];
const CONTROL = /[\u0000-\u001f\u007f]/;
const EMAIL = /^[^\s@<>()[\]\\,;:"]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
const PRE = 'pledges/', WALL = 'wall/';

const clean = (s, max) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '').slice(0, max);
const ok = (s, min, max) => s.length >= min && [...s].length <= max && !CONTROL.test(s);

// Returns a normalised record or null.
export function validPledge(b) {
  if (!b || typeof b !== 'object') return null;
  const name = clean(b.name, 80), email = clean(b.email, 254).toLowerCase(), org = clean(b.org, 100), country = clean(b.country, 60);
  if (!ok(name, 2, 80) || !EMAIL.test(email) || !ok(org, 0, 100) || !ok(country, 2, 60)) return null;
  if (!ROLES.includes(b.role)) return null;
  if (!Array.isArray(b.pledges) || !b.pledges.length || b.pledges.length > PLEDGES.length) return null;
  const pledges = [...new Set(b.pledges)];
  if (!pledges.every((p) => PLEDGES.includes(p))) return null;
  return { name, email, org, role: b.role, country, pledges, listed: b.listed === true, updates: b.updates === true };
}

export const emailKey = (email) => createHash('sha256').update('lastclick:pledge:' + email).digest('hex').slice(0, 32);
const enc = (o) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64url');
const dec = (s) => { try { return JSON.parse(Buffer.from(s, 'base64url').toString('utf8')); } catch { return null; } };

export function memoryPledges() {
  const rows = new Map(), wall = new Map();
  return {
    backend: 'memory',
    async save(rec) {
      const k = emailKey(rec.email), isNew = !rows.has(k);
      rows.set(k, rec);
      if (rec.listed) wall.set(k, { n: rec.name, o: rec.org, at: rec.signedAt }); else wall.delete(k);
      return { isNew };
    },
    async count() { return rows.size; },
    async wall(limit) { return [...wall.values()].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, limit).map(({ n, o }) => ({ name: n, org: o })); },
    async all() { return [...rows.values()]; },
    async remove(email) { const k = emailKey(email), had = rows.delete(k); wall.delete(k); return had; },
  };
}

export function blobPledges(token) {
  const sdk = import('@vercel/blob');
  const opt = { token };
  async function listAll(prefix) {
    const { list } = await sdk;
    const out = [];
    let cursor;
    do {
      const r = await list({ ...opt, prefix, limit: 1000, cursor });
      out.push(...r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return out;
  }
  return {
    backend: 'blob',
    async save(rec) {
      const { put, head, list, del } = await sdk;
      const k = emailKey(rec.email), path = `${PRE}${k}.json`;
      let isNew = true;
      try { await head(path, opt); isNew = false; } catch { /* not found: first signature */ }
      await put(path, JSON.stringify(rec), { ...opt, access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
      const old = (await list({ ...opt, prefix: `${WALL}${k}_` })).blobs.map((b) => b.url);
      if (old.length) await del(old, opt);
      if (rec.listed) {
        await put(`${WALL}${k}_${enc({ n: rec.name, o: rec.org })}`, '1', { ...opt, access: 'private', contentType: 'text/plain', addRandomSuffix: false, allowOverwrite: true });
      }
      return { isNew };
    },
    async count() { return (await listAll(PRE)).length; },
    async wall(limit) {
      return (await listAll(WALL))
        .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))
        .slice(0, limit)
        .map((b) => dec(b.pathname.slice(WALL.length).split('_').slice(1).join('_')))
        .filter(Boolean)
        .map(({ n, o }) => ({ name: n, org: o || '' }));
    },
    async all() {
      const { get } = await sdk;
      const blobs = await listAll(PRE), out = [];
      for (let i = 0; i < blobs.length; i += 8) {
        const part = await Promise.all(blobs.slice(i, i + 8).map(async (b) => {
          const r = await get(b.pathname, { ...opt, access: 'private', useCache: false });
          return r ? JSON.parse(await new Response(r.stream).text()) : null;
        }));
        out.push(...part.filter(Boolean));
      }
      return out.sort((a, b) => (a.signedAt < b.signedAt ? -1 : 1));
    },
    async remove(email) {
      const { head, list, del } = await sdk;
      const k = emailKey(email), path = `${PRE}${k}.json`;
      let had = true;
      try { await head(path, opt); } catch { had = false; }
      const urls = (await list({ ...opt, prefix: `${WALL}${k}_` })).blobs.map((b) => b.url);
      if (had) urls.push(path);
      if (urls.length) await del(urls, opt);
      return had;
    },
  };
}

export function createPledges(env = process.env) {
  if (env.BLOB_READ_WRITE_TOKEN) return blobPledges(env.BLOB_READ_WRITE_TOKEN);
  return memoryPledges();
}

let instance;
export const getPledges = () => (instance ||= createPledges());

// Production without a durable store would lose signatures on the next cold start, so refuse instead.
export const pledgesReady = (env = process.env, store = getPledges()) => store.backend !== 'memory' || env.VERCEL_ENV !== 'production';

export function toCsv(rows) {
  const cols = ['signedAt', 'name', 'email', 'org', 'role', 'country', 'pledges', 'listed', 'updates'];
  const cell = (v) => {
    let s = Array.isArray(v) ? v.join(' ') : String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // keep spreadsheet formulas out
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n') + '\n';
}
