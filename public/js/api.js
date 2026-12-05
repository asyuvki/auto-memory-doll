/* Auto Memory Doll: talking to Gemini
   With your own key: straight from the browser to Google. Without one: through the shared-key
   Netlify function at /.netlify/functions/generate. Needs prompts.js and storage.js first. */
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const API = 'https://generativelanguage.googleapis.com/v1beta';
const currentModel = () => lsGet(K.model, DEFAULT_MODEL);

/* ---------- Prompts live in prompts.js (shared with the Netlify function) ---------- */
const { MODES, CATEGORIES, buildRequest, cleanFields, isGhost, ghostFormat, tonesFor, defaultsFor } = window.AMD_PROMPTS;
const MODE_IDS = CATEGORIES.polish.modes;   // the Polish menu and Alt+1 to Alt+4

/* ---------- Safety net on the output ---------- */
function cleanOutput(text, m) {
  let t = String(text || '').trim();
  t = t.replace(/(\d)\s*[–—]\s*(\d)/g, '$1-$2');   // ranges like 3–5 -> 3-5
  t = t.replace(/\s*[–—]\s*/g, ', ');               // any other em/en dash -> comma
  t = t.replace(/,\s*,/g, ',').replace(/,\s*([.!?])/g, '$1');
  // Capitals and the final full stop are left as Gemini wrote them (Casual keeps the user's own).
  return t;
}

/* ---------- Gemini API ---------- */
async function apiError(res) {
  let msg = '';
  try { const j = await res.json(); msg = (j.error && j.error.message) || ''; } catch (e) {}
  if (res.status === 429) return new Error('You hit the free limit for now. Wait a minute and try again, or pick another model in Settings.');
  if (res.status === 400 && /api key/i.test(msg)) return new Error('That API key doesn\'t work. Check it in Settings.');
  if (res.status === 403) return new Error('Access denied. Your API key may be wrong or restricted. Check it in Settings.');
  if (res.status === 404) return new Error(`Model "${currentModel()}" isn't available. Open Settings and press Refresh.`);
  if (res.status >= 500) return new Error('Gemini is having trouble right now. Try again in a moment.');
  return new Error(msg || `Request failed (${res.status}).`);
}

// No key of your own? Letters go through the site's shared key (a Netlify function with a daily allowance).
const SHARED_API = '/.netlify/functions/generate';
const hasOwnKey = () => !!lsGet(K.key, '').trim();
class LimitError extends Error {
  constructor(kind) { super('limit'); this.kind = kind; }   // 'visitor' | 'shared' | 'unavailable'
}
async function askShared(input, m) {
  let res;
  try {
    res = await fetch(SHARED_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isGhost(m) ? { fields: input, mode: m } : { text: input, mode: m }) });
  } catch (e) { throw new LimitError('unavailable'); }   // opened as a file, or offline
  let data = {};
  try { data = await res.json(); } catch (e) {}
  if (res.ok && data.candidates) return data;
  if (data.code === 'visitor_cap') throw new LimitError('visitor');
  if (data.code === 'shared_quota') throw new LimitError('shared');
  if (!data.code || data.code === 'not_configured') throw new LimitError('unavailable');   // no shared key here (e.g. local server)
  throw new Error(data.message || `Request failed (${res.status}).`);
}

// input: the draft text (Polish) or the cleaned form answers (Ghostwrite).
async function write(input, m) {
  let j;
  if (hasOwnKey()) {
    const res = await fetch(`${API}/models/${encodeURIComponent(currentModel())}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': lsGet(K.key, '') },
      body: JSON.stringify(buildRequest(input, m))
    });
    if (!res.ok) throw await apiError(res);
    j = await res.json();
  } else {
    j = await askShared(input, m);
  }
  const cand = j.candidates && j.candidates[0];
  const raw = cand && cand.content && cand.content.parts ? cand.content.parts.map(p => p.text || '').join('') : '';
  if (!raw) {
    const reason = (cand && cand.finishReason) || (j.promptFeedback && j.promptFeedback.blockReason) || 'unknown';
    throw new Error(`Gemini returned nothing (reason: ${reason}). Try rewording or try again.`);
  }
  let parsed;
  try { parsed = JSON.parse(raw); } catch (e) { parsed = { output: raw, changes: [] }; }
  const subject = isGhost(m) && ghostFormat(m, input) === 'email' ? cleanOutput(parsed.subject, m) : '';
  return { output: cleanOutput(parsed.output, m), subject, changes: Array.isArray(parsed.changes) ? parsed.changes : [], left: j.left };
}

/* ---------- Available models (for your own key) ---------- */
function rank(n) {
  const v = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || '0');
  return [/lite/.test(n) ? 1 : 0, /preview|exp/.test(n) ? 0 : 1, v, /latest/.test(n) ? 0 : 1];
}
function compareModels(a, b) {
  const ra = rank(a), rb = rank(b);
  for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return rb[i] - ra[i];
  return a.localeCompare(b);
}
async function fetchModels(key) {
  const res = await fetch(`${API}/models?pageSize=1000`, { headers: { 'x-goog-api-key': key } });
  if (!res.ok) throw await apiError(res);
  const j = await res.json();
  return (j.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    .filter(n => /^gemini-/.test(n) && /flash/.test(n) && !/(image|tts|audio|live|thinking|embedding|native|computer)/.test(n))
    .sort(compareModels);
}
