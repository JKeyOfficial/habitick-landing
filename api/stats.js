// api/stats.js — Vercel Edge Function
// Counts rows in public.habit_completions via Supabase PostgREST (Prefer: count=exact).
// Cached in browser for 60s and at CDN edge for 5 min (s-maxage=300) on success.

export const config = { runtime: 'edge' };

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const BASELINE = 1156;

const BASE_HEADERS = {
  'Access-Control-Allow-Origin': 'https://habitick.app',
  'Access-Control-Allow-Methods': 'GET, HEAD',
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
};

export default async function handler(req) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { ...BASE_HEADERS, Allow: 'GET, HEAD' },
    });
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    return new Response(JSON.stringify({ count: BASELINE }), {
      status: 200,
      headers: { ...BASE_HEADERS, 'Cache-Control': 'no-store', 'X-Stats-Source': 'missing-env' },
    });
  }

  try {
    const baseUrl = SUPABASE_URL.trim().replace(/\/+$/, '');
    const key = SUPABASE_SERVICE_KEY.trim();
    const res = await fetch(`${baseUrl}/rest/v1/habit_completions?select=*&limit=1`, {
      method: 'GET',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Prefer: 'count=exact',
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) throw new Error(`status-${res.status}`);

    const contentRange = res.headers.get('content-range') || '';
    const total = Number.parseInt(contentRange.split('/')[1], 10);
    if (Number.isNaN(total)) throw new Error('no-content-range');

    const count = Math.max(total, BASELINE);
    return new Response(JSON.stringify({ count }), {
      status: 200,
      headers: {
        ...BASE_HEADERS,
        'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
        'X-Stats-Source': 'supabase',
      },
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message.slice(0, 40) : 'unknown';
    return new Response(JSON.stringify({ count: BASELINE }), {
      status: 200,
      headers: {
        ...BASE_HEADERS,
        'Cache-Control': 'no-store',
        'X-Stats-Source': 'fallback',
        'X-Stats-Error': reason,
      },
    });
  }
}
