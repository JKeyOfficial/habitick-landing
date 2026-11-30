import fs from 'fs';

const idx = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('css/landing.css', 'utf8');
const stats = fs.readFileSync('api/stats.js', 'utf8');
const vj = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));

const checks = [
  ['Counter section HTML', idx.includes('habit-counter-section')],
  ['Baseline digits rendered', idx.includes('data-digit="1">1</span>')],
  ['Counter label', idx.includes('habits completed to date')],
  ['Pulse dot HTML', idx.includes('habit-counter-pulse')],
  ['Counter CSS blocks', css.includes('.habit-counter-section')],
  ['Digit flip keyframe', css.includes('@keyframes digitFlip')],
  ['Pulse keyframe', css.includes('@keyframes counterPulse')],
  ['Reduced motion CSS', css.includes('prefers-reduced-motion')],
  ['Mobile responsive CSS', css.includes('max-width: 480px')],
  ['Counter JS present', idx.includes('Live Habit Counter')],
  ['Baseline fallback JS', idx.includes('BASELINE = 1156')],
  ['Fetch /api/stats', idx.includes('/api/stats')],
  ['Edge runtime api', stats.includes("runtime: 'edge'")],
  ['Supabase env vars', stats.includes('SUPABASE_SERVICE_ROLE_KEY')],
  ['CDN cache header', stats.includes('s-maxage=300')],
  ['Baseline fallback api', stats.includes('BASELINE')],
  ['vercel.json functions key', !!vj.functions],
  ['No emojis in index.html', !/[\u{1F300}-\u{1FAFF}]/u.test(idx)],
];

let pass = true;
checks.forEach(([label, ok]) => {
  if (!ok) pass = false;
  console.log((ok ? '✓' : '✗'), label);
});
process.exit(pass ? 0 : 1);

