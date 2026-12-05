/* Auto Memory Doll: sounds
   Sound files live in assets/sounds. The sound button and key clicks are wired up in app.js. */
const muted = () => lsGet(K.muted, '0') === '1';
const sfxOn = () => !muted() && lsGet(K.sfx, '1') === '1';
const keysOn = () => !muted() && lsGet(K.keys, '1') === '1';
const volume = () => Math.max(0, Math.min(100, +lsGet(K.vol, '60'))) / 100;

// A small pool per sound so fast clicks can overlap instead of cutting each other off.
function pool(file, size, gain) {
  const items = Array.from({ length: size }, () => { const a = new Audio('assets/sounds/' + file); a.preload = 'auto'; return a; });
  let i = 0;
  return {
    el: items[0],
    // extra: volume multiplier. rate: speed, which also shifts the pitch (below 1 = deeper), used for the key clicks.
    play(extra, rate) {
      const a = items[i]; i = (i + 1) % size;
      try {
        a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = false;
        a.playbackRate = rate || 1;
        a.volume = Math.max(0, Math.min(1, volume() * gain * (extra || 1)));
        a.currentTime = 0;
        const p = a.play(); if (p && p.catch) p.catch(() => {});
      } catch (e) {}
      return a;
    }
  };
}
const SND = {
  key: pool('CherryMXBlack.mp3', 8, 0.8),
  type: pool('TypewriterClick.mp3', 8, 0.75),
  finish: pool('Finish.mp3', 1, 0.9),
  stamp: pool('Stamp.mp3', 2, 1)
};

/* ---------- Button sounds: a soft wooden tap, made by the browser (no sound file) ----------
   Click = a low knock on a wooden desk; hover = a much quieter, higher tick. Both kept quiet on purpose. */
const uiOn = () => !muted() && lsGet(K.ui, '1') === '1';
let uiCtx = null;
function uiAudio() {
  try {
    uiCtx = uiCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (uiCtx.state === 'suspended') uiCtx.resume();
  } catch (e) { uiCtx = null; }
  return uiCtx;
}
function uiEnv(c, peak, dur) {
  const g = c.createGain(), t = c.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(c.destination);
  return g;
}
function uiSound(kind) {
  if (!uiOn()) return;
  const c = uiAudio(); if (!c) return;
  const v = volume(), t = c.currentTime;
  if (kind === 'hover') {
    const o = c.createOscillator(); o.frequency.value = 520;
    o.connect(uiEnv(c, 0.018 * v, 0.04)); o.start(t); o.stop(t + 0.06);
    return;
  }
  // The knock: a falling low tone plus a short burst of filtered noise for the wood grain.
  const o = c.createOscillator();
  o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
  o.connect(uiEnv(c, 0.11 * v, 0.09)); o.start(t); o.stop(t + 0.11);
  const len = Math.floor(c.sampleRate * 0.03), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const n = c.createBufferSource(), f = c.createBiquadFilter();
  n.buffer = buf; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2;
  n.connect(f); f.connect(uiEnv(c, 0.035 * v, 0.03)); n.start(t);
}
