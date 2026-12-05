/* Auto Memory Doll: storage
   Saved settings and letters, in localStorage with an in-memory backup. Loaded before audio.js, api.js and app.js. */
const K = {
  key: 'polish.apiKey', model: 'polish.model', models: 'polish.models', mode: 'polish.mode', history: 'polish.history',
  name: 'polish.name', cat: 'amd.category', gwMode: 'amd.gwMode', ui: 'violet.ui', muted: 'violet.muted', sfx: 'violet.sfx', keys: 'violet.keys', vol: 'violet.vol', lastGreet: 'violet.lastGreet', theme: 'violet.theme', cursor: 'violet.cursor'
};
const mem = {};
const lsGet = (k, d) => {
  try { const v = localStorage.getItem(k); if (v !== null) return v; } catch (e) {}
  return k in mem ? mem[k] : d;
};
const lsSet = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) {} };
const lsDel = (k) => { delete mem[k]; try { localStorage.removeItem(k); } catch (e) {} };
lsDel('polish.draft');   // drafts are no longer kept between visits

/* ---------- Letters (history): the last 30 are kept ---------- */
function getHistory() { try { return JSON.parse(lsGet(K.history, '[]')) || []; } catch (e) { return []; } }
function addHistory(item) {
  const h = getHistory(); h.unshift(item);
  lsSet(K.history, JSON.stringify(h.slice(0, 30)));
}
