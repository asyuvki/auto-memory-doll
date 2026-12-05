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
