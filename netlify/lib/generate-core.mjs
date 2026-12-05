/* The shared-key letter writer: takes { text, mode } (Polish) or { fields, mode } (Ghostwrite) from the page, checks the visitor's daily allowance,
   asks Gemini with YOUR key (kept on the server), and returns the result.
   Kept separate from the Netlify wrapper so it can be tested without Netlify. */
import { createHash } from 'node:crypto';
import prompts from '../../public/js/prompts.js';

const { MODES, buildRequest, cleanFields, isGhost } = prompts;
const API = 'https://generativelanguage.googleapis.com/v1beta';
export const DAILY_CAP_DEFAULT = 10;      // shared letters per visitor per day (override with DAILY_CAP)
export const MAX_CHARS = 4000;            // longest draft accepted on the shared key
const MODELS_DEFAULT = 'gemini-3.5-flash-lite,gemini-3.5-flash';   // tried in order when one is out of quota

const reply = (status, obj) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});

// Gemini's free quota resets at midnight Pacific time, so the visitor allowance does too.
export function pacificDay(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(d);
}

function originAllowed(origin, env) {
  if (!origin) return true;   // not a browser cross-site request
  if (env.CONTEXT === 'dev' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  const allowed = [env.URL, env.DEPLOY_PRIME_URL, env.DEPLOY_URL, ...String(env.ALLOWED_ORIGINS || '').split(',')]
    .map(s => String(s || '').trim().replace(/\/$/, '')).filter(Boolean);
  return allowed.length === 0 || allowed.includes(origin);
}

export async function handleGenerate(req, { ip, store, env, fetchImpl = fetch }) {
  if (req.method !== 'POST') return reply(405, { code: 'method', message: 'Use POST.' });
  const key = String(env.GEMINI_API_KEY || '').trim();   // a stray space or line break from pasting breaks the key
  if (!key) return reply(503, { code: 'not_configured', message: "Shared letters aren't set up yet." });
  if (!originAllowed(req.headers.get('origin'), env)) return reply(403, { code: 'origin', message: 'Not allowed.' });

  let body;
  try { body = await req.json(); } catch (e) { return reply(400, { code: 'bad_request', message: 'Bad request.' }); }
  const mode = body?.mode;
  if (typeof mode !== 'string' || !Object.prototype.hasOwnProperty.call(MODES, mode)) {
    return reply(400, { code: 'bad_request', message: 'Bad request.' });
  }
  // Polish sends a draft to edit; Ghostwrite sends the form answers to write from.
  let input, size;
  if (isGhost(mode)) {
    const c = cleanFields(mode, body?.fields);
    if (c.error) return reply(400, { code: 'bad_request', message: c.error === 'missing' ? 'Please fill in the required boxes.' : 'Bad request.' });
    input = c.fields; size = c.size;
  } else {
    input = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!input) return reply(400, { code: 'bad_request', message: 'Bad request.' });
    size = input.length;
  }
  if (size > MAX_CHARS) {
    return reply(413, { code: 'too_long', message: `That's too long for shared letters (${MAX_CHARS} characters max). Shorten it, or add your own free key in Settings.` });
  }

  // Daily allowance per visitor. The IP is hashed, never stored as-is.
  const cap = Math.max(1, parseInt(env.DAILY_CAP || '', 10) || DAILY_CAP_DEFAULT);
  const who = createHash('sha256').update(`${env.IP_SALT || 'auto-memory-doll'}|${ip || 'unknown'}`).digest('hex').slice(0, 32);
  const id = `${pacificDay()}/${who}`;
  const used = parseInt((await store.get(id)) || '0', 10) || 0;
  if (used >= cap) return reply(429, { code: 'visitor_cap', left: 0, message: "You've used today's shared letters." });
  await store.set(id, String(used + 1));

  const models = String(env.GEMINI_MODELS || MODELS_DEFAULT).split(',').map(s => s.trim()).filter(Boolean);
  const payload = JSON.stringify(buildRequest(input, mode));
  let lastStatus = 0;
  for (const model of models) {
    let res;
    try {
      res = await fetchImpl(`${API}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: payload
      });
    } catch (e) { lastStatus = 502; continue; }
    if (res.ok) {
      const j = await res.json();
      // Only pass back what the page needs (never Gemini's raw errors or anything about the key).
      return reply(200, { candidates: j.candidates, promptFeedback: j.promptFeedback, left: cap - used - 1 });
    }
    lastStatus = res.status;
    // Shows in Netlify's function logs, with Google's reason (never the key itself).
    let why = '';
    try { const e = await res.json(); why = (e.error && (e.error.status + ': ' + e.error.message)) || ''; } catch (e) {}
    console.error(`Gemini ${model} answered ${res.status} ${why.slice(0, 300)}`);
    if (res.status === 429 || res.status === 404 || res.status >= 500) continue;   // limits are per model: try the next one
    break;
  }

  // Nothing came back, so give the visitor that letter back.
  try { await store.set(id, String(used)); } catch (e) {}
  if (lastStatus === 429) return reply(429, { code: 'shared_quota', message: "Today's shared letters are used up." });
  return reply(502, { code: 'upstream', message: 'Gemini is having trouble right now. Try again in a moment.' });
}
