// api/stats.js — Vercel Edge Function
// Runs: SELECT COUNT(*) FROM public.habit_completions via Supabase PostgREST.
// Cached at the CDN edge for 5 min (s-maxage=300), stale-while-revalidate=60.
// Env vars (set in Vercel project settings — never commit these):
//   SUPABASE_URL              e.g. https://xxxx.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY your service role key

export const config = { runtime: 'edge' };

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BASELINE = 1156;

export default async function handler() {
  const headers = {
    'Access-Control-Allow-Origin': 'https://habitick.app',
    'Access-Control-Allow-Methods': 'GET',
    'Content-Type': 'application/json',
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60',
  };

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    return new Response(JSON.stringify({ count: BASELINE }), { status: 200, headers });
  }

  try {
    // Equivalent to: SELECT COUNT(*) AS count FROM public.habit_completions
    const url = `${SUPABASE_URL}/rest/v1/habit_completions?select=count()`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) throw new Error(`Supabase ${res.status}`);

    // PostgREST returns: [{ "count": 1234 }]
    const data = await res.json();
    const raw = Array.isArray(data) && data[0] ? parseInt(data[0].count, 10) : NaN;
    const count = isNaN(raw) ? BASELINE : Math.max(raw, BASELINE);

    return new Response(JSON.stringify({ count }), { status: 200, headers });
  } catch (err) {
    return new Response(JSON.stringify({ count: BASELINE }), { status: 200, headers });
  }
}
