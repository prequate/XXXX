// GET    /api/pledges?key=...&format=csv|json -> every signature, for the organisers only.
// DELETE /api/pledges?key=...&email=...        -> removes one signer (for deletion requests).
// Needs PLEDGE_ADMIN_KEY in the project's environment; without it this route does not exist (404).
import { timingSafeEqual, createHash } from 'node:crypto';
import { json } from './_lib/http.js';
import { getPledges, toCsv } from './_lib/pledge.js';

function authorised(request) {
  const want = process.env.PLEDGE_ADMIN_KEY;
  if (!want) return 404;
  const key = new URL(request.url).searchParams.get('key') || request.headers.get('x-admin-key') || '';
  return same(key, want) ? 0 : 403;
}

const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export async function GET(request) {
  const bad = authorised(request);
  if (bad) return json({ error: bad === 404 ? 'not_found' : 'forbidden' }, bad);
  const url = new URL(request.url);
  try {
    const rows = await getPledges().all();
    if (url.searchParams.get('format') === 'json') return json({ n: rows.length, rows });
    const day = new Date().toISOString().slice(0, 10);
    return new Response(toCsv(rows), {
      status: 200,
      headers: {
        'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store',
        'content-disposition': `attachment; filename="compact-pledges-${day}.csv"`,
      },
    });
  } catch {
    return json({ error: 'store_down' }, 503);
  }
}

export async function DELETE(request) {
  const bad = authorised(request);
  if (bad) return json({ error: bad === 404 ? 'not_found' : 'forbidden' }, bad);
  const email = (new URL(request.url).searchParams.get('email') || '').trim().toLowerCase();
  if (!email.includes('@')) return json({ error: 'invalid_input' }, 400);
  try {
    return json({ ok: true, removed: await getPledges().remove(email) });
  } catch {
    return json({ error: 'store_down' }, 503);
  }
}
