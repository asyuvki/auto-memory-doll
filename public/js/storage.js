/* Auto Memory Doll: storage
   Saved settings and letters, in localStorage with an in-memory backup. Loaded before audio.js, api.js and app.js. */
const K = {
  key: 'polish.apiKey', model: 'polish.model', models: 'polish.models', mode: 'polish.mode', history: 'polish.history',
  name: 'polish.name', cat: 'amd.category', gwMode: 'amd.gwMode', ui: 'violet.ui', petals: 'violet.petals', motion: 'violet.motion', muted: 'violet.muted', sfx: 'violet.sfx', keys: 'violet.keys', vol: 'violet.vol', lastGreet: 'violet.lastGreet', theme: 'violet.theme', cursor: 'violet.cursor'
};
const mem = {};
const lsGet = (k, d) => {
  try { const v = localStorage.getItem(k); if (v !== null) return v; } catch (e) {}
  return k in mem ? mem[k] : d;
};
const lsSet = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) {} };
const lsDel = (k) => { delete mem[k]; try { localStorage.removeItem(k); } catch (e) {} };
lsDel('polish.draft');   // drafts are no longer kept between visits

/* ---------- Past Letters (history): the last 50 are kept, plus every starred letter ---------- */
const HISTORY_MAX = 50;
function getHistory() { try { return JSON.parse(lsGet(K.history, '[]')) || []; } catch (e) { return []; } }
function saveHistory(list) {
  // Starred letters never count toward the limit; the oldest unstarred ones drop off first.
  let free = 0;
  const kept = list.filter(item => item.star || ++free <= HISTORY_MAX);
  lsSet(K.history, JSON.stringify(kept));
}
function addHistory(item) { const h = getHistory(); h.unshift(item); saveHistory(h); }
function toggleStar(t) {
  const h = getHistory(), item = h.find(x => x.t === t);
  if (item) { if (item.star) delete item.star; else item.star = true; saveHistory(h); }
  return !!(item && item.star);
}
function deleteLetter(t) { saveHistory(getHistory().filter(x => x.t !== t)); }
