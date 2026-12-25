// Sales rep (Base44 Closer) applications from /careers/closer/.
// No Close at all (Sarhan, 25 Dec 2026): each application is one row in the "Rep Applications" Google Sheet and one
// post in #rep-applications. It never touches the lead flow, so applicants never reach the lead jobs or reports.
// The sheet is written by our Vercel relay (blake-discord-relay /api/rep-application), which holds the Google login,
// appends only to that one sheet and guards formula cells. This site never holds a Google credential.
//
// Env (Netlify site settings, never in code):
//   REP_SHEET_RELAY_URL           relay endpoint (https://blake-discord-relay.vercel.app/api/rep-application)
//   REP_SHEET_RELAY_KEY           shared key, sent in the x-rep-key header (same value as the relay's REP_APPLICATION_KEY)
//   REP_SHEET_URL                 sheet link shown in the Discord post
//   DISCORD_BOT_TOKEN             bot token for The AI Agency Builder Team server
//   REP_APPLICATIONS_CHANNEL_ID   #rep-applications channel id

const TRACK_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];

const FIELDS = [
  ['full_name', 'Full name', 120, true],
  ['email', 'Email', 200, true],
  ['phone', 'Phone', 30, true],
  ['country', 'Country', 80, true],
  ['city_state', 'City and state', 120, false],
  ['social', 'Social link', 300, true],
  ['heard_from', 'How they heard about the role', 300, true],
  ['experience', 'Phone sales experience (how long, where, average deal size)', 3000, true],
  ['lifetime_cash', 'Lifetime cash collected (estimate)', 120, false],
  ['close_rate', 'Latest close rate and offer', 300, false],
  ['training', 'Sales training programs', 2000, false],
  ['work_now', 'Current work situation', 2000, true],
  ['schedule_ok', 'Can commit to full-time', 10, true],
  ['start_when', 'How soon they can start', 200, true],
  ['setup_ok', 'Laptop, internet and clean video background', 10, true],
  ['why', 'Why this role and this team', 3000, true],
  ['loom', 'Loom (must open with JARVIS)', 300, true],
];

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const cleanPhone = (v) => v.replace(/[\s().-]/g, '');
const phoneOk = (v) => /^\+[1-9]\d{6,14}$/.test(cleanPhone(v));
function parseUrl(v) { try { return new URL(v); } catch { return null; } }
function loomOk(v) { const u = parseUrl(v); return !!u && u.protocol === 'https:' && /(^|\.)loom\.com$/i.test(u.hostname) && u.pathname.length > 1; }
function urlOk(v) { const u = parseUrl(v); return !!u && /^https?:$/.test(u.protocol) && u.hostname.includes('.'); }

export function validate(body) {
  const out = {}; const errors = [];
  for (const [key, , max, required] of FIELDS) {
    const raw = typeof body[key] === 'string' ? body[key].trim() : '';
    if (raw.length > max) { errors.push(key); continue; }
    if (required && !raw) { errors.push(key); continue; }
    out[key] = raw;
  }
  if (out.email && !EMAIL_RE.test(out.email)) errors.push('email');
  if (out.phone && !phoneOk(out.phone)) errors.push('phone');
  if (out.loom && !loomOk(out.loom)) errors.push('loom');
  if (out.social && !urlOk(out.social)) errors.push('social');
  if (out.full_name && out.full_name.length < 2) errors.push('full_name');
  for (const k of ['schedule_ok', 'setup_ok']) if (out[k] && !['Yes', 'No'].includes(out[k])) errors.push(k);
  const tracking = {};
  const t = body.tracking && typeof body.tracking === 'object' ? body.tracking : {};
  for (const k of TRACK_KEYS) if (typeof t[k] === 'string' && t[k].trim()) tracking[k] = t[k].trim().slice(0, 300);
  const page = typeof body.page === 'string' ? body.page.trim().slice(0, 1000) : '';
  return { data: out, tracking, page, errors: [...new Set(errors)] };
}

const clip = (s, n) => (s.length > n ? s.slice(0, n - 3) + '...' : s);

export function buildDiscord(d, tracking, sheetUrl) {
  const src = TRACK_KEYS.filter((k) => k !== 'fbclid' && tracking[k]).map((k) => `${k.replace('utm_', '')}=${tracking[k]}`).join(', ') || 'none';
  const lines = [
    `**New rep application: ${clip(d.full_name, 80)}**`,
    `Location: ${clip([d.city_state, d.country].filter(Boolean).join(', '), 120)}`,
    `Experience: ${clip(d.experience.replace(/\s+/g, ' '), 220)}`,
    `Lifetime cash: ${clip(d.lifetime_cash || '-', 80)} | Close rate: ${clip((d.close_rate || '-').replace(/\s+/g, ' '), 120)}`,
    `Full-time OK: ${d.schedule_ok} | Setup OK: ${d.setup_ok} | Start: ${clip(d.start_when, 80)}`,
    `Heard from: ${clip(d.heard_from, 120)} | UTM: ${clip(src, 200)}`,
    `Loom: <${d.loom}>`,
    `Sheet: <${sheetUrl}>`,
  ];
  return lines.join('\n');
}

const laTime = (d) => new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
}).format(d).replace(',', '');

// One row: UTC time, LA time, the 17 answers in form order, the 6 tracking values, page URL (26 cells).
export function buildRow(d, tracking, page, now = new Date()) {
  return [
    now.toISOString().replace('T', ' ').slice(0, 19),
    laTime(now),
    ...FIELDS.map(([key]) => d[key] || ''),
    ...TRACK_KEYS.map((k) => tracking[k] || ''),
    page || '',
  ];
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { ok: false, error: 'Method not allowed' });
  const env = process.env;
  if (!env.REP_SHEET_RELAY_URL || !env.REP_SHEET_RELAY_KEY) {
    console.log('rep-application: missing env');
    return json(500, { ok: false, error: 'Applications are not open right now. Please try again later.' });
  }
  let body;
  try { body = await req.json(); } catch { return json(400, { ok: false, error: 'Something went wrong. Please try again.' }); }
  if (body && typeof body.website === 'string' && body.website.trim()) return json(200, { ok: true }); // honeypot: bots get a silent ok

  const { data, tracking, page, errors } = validate(body || {});
  if (errors.length) return json(400, { ok: false, error: 'Please check these fields: ' + errors.join(', ').replace(/_/g, ' '), fields: errors });

  let saved;
  try {
    const r = await fetch(env.REP_SHEET_RELAY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-rep-key': env.REP_SHEET_RELAY_KEY },
      body: JSON.stringify({ row: buildRow(data, tracking, page) }),
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
    });
    saved = await r.json().catch(() => ({}));
    if (!r.ok || !saved.ok) throw new Error('relay ' + r.status);
  } catch (e) {
    console.log('rep-application sheet error:', String(e));
    return json(502, { ok: false, error: 'We could not save your application. Please try again in a minute.' });
  }

  if (env.DISCORD_BOT_TOKEN && env.REP_APPLICATIONS_CHANNEL_ID) {
    try {
      const r = await fetch(`https://discord.com/api/v10/channels/${env.REP_APPLICATIONS_CHANNEL_ID}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: buildDiscord(data, tracking, env.REP_SHEET_URL || 'Rep Applications sheet'), allowed_mentions: { parse: [] } }),
      });
      if (!r.ok) console.log('rep-application discord', r.status, (await r.text()).slice(0, 300));
    } catch (e) { console.log('rep-application discord error:', String(e)); }
  } else console.log('rep-application: discord env missing, post skipped');

  console.log('rep-application saved row', saved.row || '');
  return json(200, { ok: true });
};

