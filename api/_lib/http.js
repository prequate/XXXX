// Shared request helpers for the Vercel Node functions (Web Request/Response handlers).
import { createHmac, randomBytes } from 'node:crypto';

const BASE_SALT = process.env.LC_SALT || randomBytes(32).toString('hex'); // random per instance when unset

export const today = () => new Date().toISOString().slice(0, 10);

export function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {
    status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

// Requires application/json (so cross-site pages need a CORS preflight we never grant) and a size cap.
export async function readJson(request, maxChars) {
  if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return null;
  const text = await request.text();
  if (text.length > maxChars) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch { return null; }
}

// Salted, daily-rotating hash: no IP or checked domain is ever stored in clear.
export function saltedKey(value) {
  const daily = createHmac('sha256', BASE_SALT).update(today()).digest();
  return createHmac('sha256', daily).update(String(value)).digest('hex').slice(0, 32);
}

export function clientKey(request) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  return saltedKey('ip:' + ip);
}
