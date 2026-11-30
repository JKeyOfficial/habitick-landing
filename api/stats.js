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
    const baseUrl = SUPABASE_URL.replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/rest/v1/habit_completions?select=*`, {
      method: 'HEAD',
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        Prefer: 'count=exact',
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) throw new Error(`Supabase ${res.status}`);

    const contentRange = res.headers.get('content-range') || '';
    const total = Number.parseInt(contentRange.split('/')[1], 10);
    if (Number.isNaN(total)) throw new Error('Missing content-range');

    const count = Math.max(total, BASELINE);
    return new Response(JSON.stringify({ count }), {
      status: 200,
      headers: {
        ...BASE_HEADERS,
        'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
        'X-Stats-Source': 'supabase',
      },
    });
  } catch {
    return new Response(JSON.stringify({ count: BASELINE }), {
      status: 200,
      headers: { ...BASE_HEADERS, 'Cache-Control': 'no-store', 'X-Stats-Source': 'fallback' },
    });
  }
}
