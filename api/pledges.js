// GET /api/pledges?key=...&format=csv|json -> every signature, for the organisers only.
// Needs PLEDGE_ADMIN_KEY in the project's environment; without it this route does not exist (404).
import { timingSafeEqual, createHash } from 'node:crypto';
import { json } from './_lib/http.js';
import { getPledges, toCsv } from './_lib/pledge.js';

const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export async function GET(request) {
  const want = process.env.PLEDGE_ADMIN_KEY;
  if (!want) return json({ error: 'not_found' }, 404);
  const url = new URL(request.url);
  const key = url.searchParams.get('key') || request.headers.get('x-admin-key') || '';
  if (!same(key, want)) return json({ error: 'forbidden' }, 403);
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
