// api/stats.js — Vercel Edge Function
// Runs: SELECT COUNT(*) FROM public.habit_completions via Supabase PostgREST.
// Cached in browser for 60s and at CDN edge for 5 min (s-maxage=300).

export const config = { runtime: 'edge' };

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BASELINE = 1156;

const HEADERS = {
  'Access-Control-Allow-Origin': 'https://habitick.app',
  'Access-Control-Allow-Methods': 'GET, HEAD',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
  'X-Content-Type-Options': 'nosniff',
};

export default async function handler(req) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { ...HEADERS, Allow: 'GET, HEAD' },
    });
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    return new Response(JSON.stringify({ count: BASELINE }), { status: 200, headers: HEADERS });
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/habit_completions?select=count()`, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) throw new Error(`Supabase ${res.status}`);

    const data = await res.json();
    const raw = Array.isArray(data) && data[0] ? Number.parseInt(data[0].count, 10) : Number.NaN;
    const count = Number.isNaN(raw) ? BASELINE : Math.max(raw, BASELINE);

    return new Response(JSON.stringify({ count }), { status: 200, headers: HEADERS });
  } catch {
    return new Response(JSON.stringify({ count: BASELINE }), { status: 200, headers: HEADERS });
  }
}
