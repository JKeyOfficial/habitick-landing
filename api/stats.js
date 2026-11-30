// api/stats.js — Vercel Serverless Function
// Returns the total number of completed habit entries from Supabase.
// Cached at the CDN edge for 5 minutes (s-maxage=300) so we never hammer
// the DB on every page load, and stale-while-revalidate=60 keeps it snappy.
// The Supabase service role key is kept in SUPABASE_SERVICE_ROLE_KEY (env var,
// set in Vercel project settings — never committed to source control).

export const config = { runtime: 'edge' };

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Fallback baseline (shown if Supabase is unavailable or env vars missing)
const BASELINE = 1156;

export default async function handler(req) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': 'https://habitick.app',
    'Access-Control-Allow-Methods': 'GET',
    'Content-Type': 'application/json',
    // Edge CDN: cache 5 min, serve stale for up to 1 min while revalidating
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60',
  };

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    return new Response(JSON.stringify({ count: BASELINE, cached: true }), {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    // COUNT(*) via the PostgREST aggregate endpoint (no row data returned)
    // Replace 'habit_completions' with your actual table name.
    const url = `${SUPABASE_URL}/rest/v1/habit_completions?select=count`;
    const res = await fetch(url, {
      method: 'HEAD',
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        Prefer: 'count=exact',
      },
    });

    if (!res.ok) {
      throw new Error(`Supabase returned ${res.status}`);
    }

    // PostgREST returns the total count in the Content-Range header: "0-0/1234"
    const contentRange = res.headers.get('content-range') || '';
    const total = parseInt(contentRange.split('/')[1], 10);
    const count = isNaN(total) ? BASELINE : Math.max(total, BASELINE);

    return new Response(JSON.stringify({ count }), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (err) {
    // On any error, return the baseline — counter degrades gracefully
    return new Response(JSON.stringify({ count: BASELINE, error: err.message }), {
      status: 200,
      headers: corsHeaders,
    });
  }
}

