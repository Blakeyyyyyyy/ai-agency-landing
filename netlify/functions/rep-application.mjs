// Sales rep (Base44 Closer) applications from /careers/closer/.
// Separate from the lead flow on purpose: it never calls create-lead, never creates an Opportunity,
// never sets Lead Source, Country, Setter or Base44 Status, and it marks the lead as already notified
// so the Close lead.created webhook (relay new-lead.js) does not post it to #new-lead with a Claim button.
//
// Env (Netlify site settings, never in code):
//   CLOSE_API_KEY                 Close API key
//   REP_APPLICANT_STATUS_ID       Close lead status id for "Rep Applicant"
//   DISCORD_BOT_TOKEN             bot token for The AI Agency Builder Team server
//   REP_APPLICATIONS_CHANNEL_ID   #rep-applications channel id

const NOTIFIED_FIELD = 'custom.cf_OAyeIig7ipc6hdzNWa7w37yB4gpQIW1XjJnIdYOZBHt'; // "New Lead Notified" - relay new-lead.js skips "Yes"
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
  ['lifetime_cash', 'Lifetime cash collected (estimate)', 120, true],
  ['close_rate', 'Latest close rate and offer', 300, true],
  ['training', 'Sales training programs', 2000, true],
  ['work_now', 'Current work situation', 2000, true],
  ['schedule_ok', 'Schedule works for them', 10, true],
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
  return { data: out, tracking, errors: [...new Set(errors)] };
}

export function buildNote(d, tracking, when) {
  const lines = ['SALES REP APPLICATION (/careers/closer/)', `Submitted: ${when}`, ''];
  for (const [key, label] of FIELDS) lines.push(`${label}:`, d[key] || '-', '');
  lines.push('Tracking:');
  for (const k of TRACK_KEYS) lines.push(`${k}: ${tracking[k] || '-'}`);
  return lines.join('\n');
}

const clip = (s, n) => (s.length > n ? s.slice(0, n - 3) + '...' : s);

export function buildDiscord(d, tracking, leadUrl) {
  const src = TRACK_KEYS.filter((k) => k !== 'fbclid' && tracking[k]).map((k) => `${k.replace('utm_', '')}=${tracking[k]}`).join(', ') || 'none';
  const lines = [
    `**New rep application: ${clip(d.full_name, 80)}**`,
    `Location: ${clip([d.city_state, d.country].filter(Boolean).join(', '), 120)}`,
    `Experience: ${clip(d.experience.replace(/\s+/g, ' '), 220)}`,
    `Lifetime cash: ${clip(d.lifetime_cash, 80)} | Close rate: ${clip(d.close_rate.replace(/\s+/g, ' '), 120)}`,
    `Schedule OK: ${d.schedule_ok} | Setup OK: ${d.setup_ok} | Start: ${clip(d.start_when, 80)}`,
    `Heard from: ${clip(d.heard_from, 120)} | UTM: ${clip(src, 200)}`,
    `Loom: <${d.loom}>`,
    `Close: <${leadUrl}>`,
  ];
  return lines.join('\n');
}

async function close(path, init = {}) {
  const auth = Buffer.from(`${process.env.CLOSE_API_KEY}:`).toString('base64');
  const r = await fetch(`https://api.close.com/api/v1${path}`, {
    ...init,
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Close ${path} ${r.status}: ${JSON.stringify(j).slice(0, 300)}`);
  return j;
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { ok: false, error: 'Method not allowed' });
  const env = process.env;
  if (!env.CLOSE_API_KEY || !env.REP_APPLICANT_STATUS_ID) {
    console.log('rep-application: missing env');
    return json(500, { ok: false, error: 'Applications are not open right now. Please try again later.' });
  }
  let body;
  try { body = await req.json(); } catch { return json(400, { ok: false, error: 'Something went wrong. Please try again.' }); }
  if (body && typeof body.website === 'string' && body.website.trim()) return json(200, { ok: true }); // honeypot: bots get a silent ok

  const { data, tracking, errors } = validate(body || {});
  if (errors.length) return json(400, { ok: false, error: 'Please check these fields: ' + errors.join(', ').replace(/_/g, ' '), fields: errors });

  const when = new Date().toISOString();
  let lead;
  try {
    const contact = { name: data.full_name, emails: [{ email: data.email, type: 'office' }], phones: [{ phone: cleanPhone(data.phone), type: 'mobile' }] };
    if (data.social) contact.urls = [{ url: data.social, type: 'url' }];
    lead = await close('/lead/', {
      method: 'POST',
      body: JSON.stringify({
        name: `Rep Applicant - ${data.full_name}`,
        status_id: env.REP_APPLICANT_STATUS_ID,
        description: 'Sales rep application from /careers/closer/. Not a Base44 lead.',
        contacts: [contact],
        [NOTIFIED_FIELD]: 'Yes',
      }),
    });
    await close('/activity/note/', { method: 'POST', body: JSON.stringify({ lead_id: lead.id, note: buildNote(data, tracking, when) }) });
  } catch (e) {
    console.log('rep-application close error:', String(e));
    return json(502, { ok: false, error: 'We could not save your application. Please try again in a minute.' });
  }

  const leadUrl = `https://app.close.com/lead/${lead.id}/`;
  if (env.DISCORD_BOT_TOKEN && env.REP_APPLICATIONS_CHANNEL_ID) {
    try {
      const r = await fetch(`https://discord.com/api/v10/channels/${env.REP_APPLICATIONS_CHANNEL_ID}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: buildDiscord(data, tracking, leadUrl), allowed_mentions: { parse: [] } }),
      });
      if (!r.ok) console.log('rep-application discord', r.status, (await r.text()).slice(0, 300));
    } catch (e) { console.log('rep-application discord error:', String(e)); }
  } else console.log('rep-application: discord env missing, post skipped');

  console.log('rep-application saved', lead.id);
  return json(200, { ok: true });
};

