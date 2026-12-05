/* Auto Memory Doll: the page
   Everything you see and click: theme, greeting, desk objects, letter animation, dialogs.
   Uses storage.js, audio.js and api.js, which load first. */
(() => {
  /* ---------- Animations: follow the device's reduce-motion setting unless Settings says otherwise ---------- */
  const deviceReduce = !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let reducedMotion = deviceReduce;
  function applyMotion() {
    const v = lsGet(K.motion, '');               // '' = follow the device, '1' = reduce, '0' = full animations
    reducedMotion = v === '' ? deviceReduce : v === '1';
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }
  applyMotion();

  /* ---------- Elements ---------- */
  const $ = (id) => document.getElementById(id);
  const draft = $('draft'), output = $('output'), fixBtn = $('fixBtn'), seal = $('seal');
  const outCard = $('outCard'), errorBox = $('error'), changesBox = $('changes');
  const settingsDlg = $('settingsDlg'), keyInput = $('keyInput'), modelSelect = $('modelSelect'), modelHint = $('modelHint'), nameInput = $('nameInput');
  const modeBtn = $('modeBtn'), modeMenu = $('modeMenu');

  let mode = MODE_IDS.includes(lsGet(K.mode, '')) ? lsGet(K.mode, '') : 'natural';   // Polish mode
  let cat = lsGet(K.cat, 'polish') === 'ghostwrite' ? 'ghostwrite' : 'polish';       // which tab is open
  let gwMode = CATEGORIES.ghostwrite.modes.includes(lsGet(K.gwMode, '')) ? lsGet(K.gwMode, '') : 'email';
  const subjectRow = $('subjectRow'), subjectOut = $('subjectOut'), outMarks = $('outMarks'), gwWrite = $('gwWrite');
  let busy = false;
  let runAfterSave = false;
  let typingJob = 0;

  /* ---------- Light / dark mode (dark by default, choice saved in this browser) ---------- */
  const themeBtn = $('themeBtn');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  function isLight() { return document.documentElement.dataset.theme === 'light'; }
  function applyTheme(light) {
    if (light) {
      document.documentElement.dataset.theme = 'light';
      // Only download the full wallpaper once light mode is actually used.
      if (!$('wall').style.backgroundImage) $('wall').style.backgroundImage = "url('assets/decals/background-light.jpg')";
    } else {
      delete document.documentElement.dataset.theme;
    }
    const label = light ? 'Switch to dark mode' : 'Switch to light mode';
    themeBtn.title = label; themeBtn.setAttribute('aria-label', label);
    if (themeMeta) themeMeta.content = light ? '#e8e2d4' : '#11161d';
    $('themeInput').checked = light;   // the switch in Settings follows the header button
  }
  applyTheme(isLight());
  themeBtn.addEventListener('click', () => {
    const light = !isLight();
    applyTheme(light);
    lsSet(K.theme, light ? 'light' : 'dark');
  });

  /* ---------- Custom cursor: a brass fountain-pen nib (PC only, can be turned off in Settings) ---------- */
  const NIB_PATH = 'M12 2C13.6 6 17 9.5 17 14L15.5 21H8.5L7 14C7 9.5 10.4 6 12 2Z';
  const NIB_DEFS = '<defs><linearGradient id="b" x1="0" x2="1"><stop offset="0" stop-color="#6e5121"/><stop offset=".5" stop-color="#dcb76c"/><stop offset="1" stop-color="#8c6a2c"/></linearGradient></defs>';
  const nibBody = () =>
    `<path d="${NIB_PATH}" fill="none" stroke="#fff6e4" stroke-opacity=".9" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="${NIB_PATH}" fill="url(#b)" stroke="#1b120a" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M7.7 17.2H16.3" stroke="#1b120a" stroke-width=".9"/>` +
    `<path d="M12 3.6V12.4" stroke="#1b120a" stroke-width="1"/><circle cx="12" cy="13.6" r="1.3" fill="#1b120a"/>`;
  const CURSOR_SVGS = {
    // Default: nib pointing up-left, the very tip is the hotspot
    default: [`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">${NIB_DEFS}<g transform="translate(-10 0) rotate(-45 12 2)">${nibBody()}</g></svg>`, 2, 2],
    // Clickable: a more upright, tilted nib with a little burgundy wax seal
    pointer: [`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">${NIB_DEFS}<g transform="translate(-9 0) rotate(-20 12 2)">${nibBody()}</g><circle cx="18.6" cy="18.6" r="4.4" fill="#8f3b3d" stroke="#fff6e4" stroke-opacity=".9" stroke-width="1.4"/><circle cx="18.6" cy="18.6" r="1.6" fill="#d98a7f"/></svg>`, 3, 2],
    // Text areas: a crisp ink I-beam with a light outline so selecting text stays easy
    text: [`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none" stroke-linecap="round"><path d="M8.5 3.5Q12 3.5 12 6.5V17.5Q12 20.5 8.5 20.5M15.5 3.5Q12 3.5 12 6.5M12 17.5Q12 20.5 15.5 20.5M10 12H14" stroke="#fff6e4" stroke-opacity=".9" stroke-width="3.4"/><path d="M8.5 3.5Q12 3.5 12 6.5V17.5Q12 20.5 8.5 20.5M15.5 3.5Q12 3.5 12 6.5M12 17.5Q12 20.5 15.5 20.5M10 12H14" stroke="#241a10" stroke-width="1.4"/></g></svg>`, 12, 12]
  };
  const cursorCapable = !!window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches && !deviceReduce;
  if (!cursorCapable) { const f = document.querySelector('.cursor-field'); if (f) f.hidden = true; }
  function applyCursor() {
    const on = cursorCapable && lsGet(K.cursor, '1') === '1';
    const root = document.documentElement;
    root.classList.toggle('pen-cursor', on);
    if (!on) return;
    for (const [name, [svg, x, y]] of Object.entries(CURSOR_SVGS)) {
      const fallback = name === 'default' ? 'auto' : name;
      root.style.setProperty(`--cur-${name}`, `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${fallback}`);
    }
  }
  applyCursor();

  /* ---------- Wallpaper reveal (dark mode): a soft spot with a fading trail follows the mouse (PC only) ---------- */
  (function wallpaperReveal() {
    const el = $('reveal');
    if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    el.style.backgroundImage = "url('assets/decals/background-web.jpg')";

    const RADIUS = 210;          // ~420px spot
    const IDLE_MS = 1200;        // fade out after the mouse rests this long
    const HIDDEN = 'linear-gradient(transparent, transparent)';
    const target = { x: 0, y: 0 }, head = { x: 0, y: 0 };
    let alpha = 0, wantAlpha = 0, lastMove = 0, running = false, seen = false;
    let trail = [];              // { x, y, life }

    const spot = (x, y, r, a) =>
      `radial-gradient(circle ${r.toFixed(0)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, ` +
      `rgba(0,0,0,${a.toFixed(3)}) 0%, rgba(0,0,0,${(a * 0.55).toFixed(3)}) 50%, transparent 100%)`;

    function setMask(m) { el.style.webkitMaskImage = m; el.style.maskImage = m; }

    function frame(now) {
      if (now - lastMove > IDLE_MS) wantAlpha = 0;
      const ease = reducedMotion ? 1 : 0.16;
      head.x += (target.x - head.x) * ease;
      head.y += (target.y - head.y) * ease;
      alpha += (wantAlpha - alpha) * 0.08;

      if (!reducedMotion) {
        const last = trail[trail.length - 1];
        if (alpha > 0.05 && (!last || Math.hypot(head.x - last.x, head.y - last.y) > 8)) {
          trail.push({ x: head.x, y: head.y, life: 0.6 * alpha });
          if (trail.length > 12) trail.shift();
        }
        trail.forEach(p => { p.life -= 0.022; });
        trail = trail.filter(p => p.life > 0.01);
      }

      if (alpha < 0.01 && !trail.length && wantAlpha === 0) {
        setMask(HIDDEN); running = false; return;
      }
      const layers = trail.map(p => spot(p.x, p.y, RADIUS * (0.7 + p.life * 0.5), p.life * 0.6));
      layers.push(spot(head.x, head.y, RADIUS, alpha));
      setMask(layers.join(','));
      requestAnimationFrame(frame);
    }

    window.addEventListener('mousemove', e => {
      if (isLight()) return;     // light mode shows the whole wallpaper, nothing to reveal
      target.x = e.clientX; target.y = e.clientY;
      if (!seen) { head.x = target.x; head.y = target.y; seen = true; }
      wantAlpha = 1; lastMove = performance.now();
      if (!running) { running = true; requestAnimationFrame(frame); }
    }, { passive: true });
    document.addEventListener('mouseout', e => { if (!e.relatedTarget) { wantAlpha = 0; seen = false; } });
    window.addEventListener('blur', () => { wantAlpha = 0; });
  })();

  /* ---------- Petals and falling paper (can be turned off in Settings; hidden while animations are reduced) ---------- */
  function buildPetals() {
    const box = $('petals');
    for (let i = 0; i < 8; i++) {
      const p = document.createElement('span');
      p.className = 'petal';
      p.style.left = (Math.random() * 100) + 'vw';
      p.style.animationDuration = (18 + Math.random() * 14) + 's';
      p.style.animationDelay = (-Math.random() * 30) + 's';
      box.appendChild(p);
    }
    // Paper sheets: fewer on phones, each with its own size, speed, sway and tumble.
    const sheets = matchMedia('(max-width: 600px)').matches ? 3 : 6;
    for (let i = 0; i < sheets; i++) {
      const s = document.createElement('span');
      s.className = 'paper-fall';
      const scale = 0.7 + Math.random() * 0.6;
      s.style.left = (4 + (i + Math.random() * 0.8) * (92 / sheets)) + 'vw';   // spread across the width
      s.style.width = (26 * scale).toFixed(1) + 'px';
      s.style.height = (34 * scale).toFixed(1) + 'px';
      const dur = 24 + Math.random() * 14;
      s.style.animationDuration = dur + 's';
      s.style.animationDelay = (-Math.random() * dur) + 's';
      const sheet = document.createElement('i');
      sheet.style.animationDuration = (6 + Math.random() * 5) + 's';
      const rnd = (a, b) => (a + Math.random() * (b - a)).toFixed(1) + 'deg';
      sheet.style.setProperty('--rz', rnd(-80, 80));                                   // base angle: portrait, slanted or landscape
      sheet.style.setProperty('--sw', rnd(8, 18));                                     // how far it rocks around that angle
      sheet.style.setProperty('--tx', (Math.random() < .5 ? '-' : '') + rnd(25, 50));  // forward/back tilt
      sheet.style.setProperty('--ty', (Math.random() < .5 ? '-' : '') + rnd(20, 45));  // side-to-side tilt
      sheet.style.animationDelay = (-Math.random() * 6) + 's';
      s.appendChild(sheet);
      box.appendChild(s);
    }
  }
  function applyPetals() {
    const on = lsGet(K.petals, '1') === '1';
    if (on && !$('petals').children.length) buildPetals();
    $('petals').hidden = !on;
  }
  applyPetals();

  /* ---------- Greeting: the whole line is erased and retyped, always centred ---------- */
  function greetingTitles() {
    const h = new Date().getHours();
    const part = h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    return [
      [part, ''], ['Welcome back', ''], ['Hello again', ''], ['Ready when you are', ''],
      ['What shall we write', '?'], ['A letter for someone', '?'], ["Let's find the words", ''],
      ['Back at the desk', ''], ["The typewriter's ready", ''], ['Who needs a reply', '?']
    ];
  }
  const greetH1 = $('greetH1'), gText = $('gText');
  let greetIndex = -1, greetBusy = false;
  function pickLine() {
    const titles = greetingTitles();
    let i; do { i = Math.floor(Math.random() * titles.length); } while (i === greetIndex && titles.length > 1);
    greetIndex = i;
    const [phrase, end] = titles[i];
    const name = lsGet(K.name, '').trim();
    return phrase + (name ? ', ' + name : '') + end;
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function typeGreeting(first) {
    if (greetBusy) return;
    greetBusy = true;
    const line = pickLine();
    greetH1.setAttribute('aria-label', line);
    if (reducedMotion) { gText.textContent = line; greetBusy = false; return; }
    greetH1.classList.add('g-typing');
    if (!first) {
      for (let t = gText.textContent; t.length; ) { t = t.slice(0, -1); gText.textContent = t; await wait(16); }
      await wait(180);
    }
    for (let i = 1; i <= line.length; i++) { gText.textContent = line.slice(0, i); await wait(30 + Math.random() * 25); }
    greetH1.classList.remove('g-typing');
    greetBusy = false;
  }
  function updateGreeting(titleOnly) {
    const subs = [
      'Who are we writing to today?',
      "Tell me what you mean. I'll find the words.",
      'Messy thoughts in, clear letter out.',
      'Every message deserves the right words.',
      "Write it rough. I'll tidy it up.",
      'Which client is waiting on a reply?',
      'Your words, just clearer.',
      "Say it your way. I'll make it read right.",
      "Ink's fresh, paper's ready."
    ];
    // Small line: a new one each visit (not the same as last time). It stays put while the big line rotates.
    const last = lsGet(K.lastGreet, '');
    let si; do { si = Math.floor(Math.random() * subs.length); } while (String(si) === last && subs.length > 1);
    lsSet(K.lastGreet, String(si));
    if (!titleOnly) $('greetSub').textContent = subs[si];
  }
  updateGreeting();
  setTimeout(() => typeGreeting(true), reducedMotion ? 0 : 450);

  // Rewrite the big line every 9 seconds (paused while the tab is hidden).
  const GREET_EVERY = 9000;
  setInterval(() => { if (!document.hidden) typeGreeting(false); }, GREET_EVERY);

  /* ---------- Header plank: shown at the top of the page, fades out once you scroll ---------- */
  {
    const topBar = document.querySelector('.top'), toTop = $('toTop');
    const onScroll = () => {
      topBar.classList.toggle('scrolled', window.scrollY > 8);
      const show = window.scrollY > Math.min(400, window.innerHeight * 0.5);   // back-to-top appears once you're well down the page
      toTop.classList.toggle('show', show);
      toTop.tabIndex = show ? 0 : -1;
    };
    toTop.addEventListener('click', () => {
      autoFollow = false;   // don't let the letter auto-scroll pull you back down
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      toTop.blur();
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Sound button and key clicks (the sound files are set up in js/audio.js) ---------- */
  function renderSound() {
    const m = muted();
    $('soundBtn').setAttribute('aria-pressed', String(!m));
    $('soundOn').hidden = m; $('soundOff').hidden = !m;
    $('soundBtn').title = m ? 'Sounds: off' : 'Sounds: on';
  }
  $('soundBtn').addEventListener('click', () => { lsSet(K.muted, muted() ? '0' : '1'); renderSound(); });
  renderSound();

  // Keyboard clicks while typing in the draft box and the Ghostwrite boxes.
  // Like a real keyboard: letters differ only slightly (a fixed, subtle pitch per key), while the big stabilised keys
  // (Space, Enter, Backspace, Shift, Tab, Caps Lock) are deeper and "thockier". A tiny wobble keeps fast typing from sounding looped.
  // Every key clicks, modifiers included; holding a key down clicks only once.
  const BIG_KEYS = {
    Space: [0.8, 1.15], Enter: [0.84, 1.12], NumpadEnter: [0.84, 1.12], Backspace: [0.88, 1.05],
    ShiftLeft: [0.9, 1.05], ShiftRight: [0.9, 1.05], Tab: [0.92, 1.03], CapsLock: [0.93, 1.03]
  };
  function keyVoice(code) {
    if (BIG_KEYS[code]) return BIG_KEYS[code];
    let h = 2166136261;                                              // FNV-1a hash of the key's name, well mixed
    for (const ch of code) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h >>>= 0;
    const spread = ((h & 1023) / 1023) * 2 - 1;                      // -1 to 1, fixed for this key
    return [1 + spread * 0.02, 0.97 + ((h >>> 10) & 255) / 255 * 0.06];   // subtle: pitch 0.98 to 1.02, volume 0.97 to 1.03
  }
  let lastKey = 0;
  const keyClick = (e) => {
    if (!keysOn() || e.repeat) return;   // holding a key clicks once, like a real one
    const now = performance.now();
    if (now - lastKey < 10) return;      // only stops exact double-fires; Shift then a letter both click
    lastKey = now;
    const [pitch, vol] = keyVoice(e.code || (e.key === ' ' ? 'Space' : String(e.key)));
    SND.key.play(vol * (0.95 + Math.random() * 0.1), pitch * (0.995 + Math.random() * 0.01));
  };
  [draft, 'gwGot', 'gwTo', 'gwAbout', 'gwDetails', 'lettersSearch'].forEach(el => (typeof el === 'string' ? $(el) : el).addEventListener('keydown', keyClick));

  // Button sounds: a soft wooden tap on click, a fainter tick on hover (hover only with a mouse).
  // The Write buttons and the postage stamp are left out: they already have their own sounds.
  const UI_SEL = 'button, a[href], [role="tab"], [role="radio"], [role="menuitemradio"], summary, label.check, label.switch, select';
  const UI_SKIP = '#fixBtn, #gwWrite, .postage';
  const uiTarget = (el) => {
    const t = el && el.closest && el.closest(UI_SEL);
    return t && !t.matches(UI_SKIP) && !t.disabled && t.getAttribute('aria-disabled') !== 'true' ? t : null;
  };
  let uiReady = false;   // browsers only allow sound after the first click or key press
  const unlockUi = () => { uiReady = true; uiAudio(); };
  document.addEventListener('pointerdown', unlockUi, { once: true, capture: true });
  document.addEventListener('keydown', unlockUi, { once: true, capture: true });
  let lastTap = 0;
  document.addEventListener('click', (e) => {
    if (!uiTarget(e.target)) return;
    const now = performance.now();
    if (now - lastTap < 60) return;   // clicking a label also clicks its checkbox: one tap, not two
    lastTap = now; uiSound('click');
  }, true);
  const canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (canHover) {
    document.addEventListener('pointerover', (e) => {
      if (!uiReady) return;
      const t = uiTarget(e.target);
      if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) uiSound('hover');   // once per element, not per child
    });
  }

  /* ---------- Category tabs: Polish (edit what you wrote) and Ghostwrite (written for you) ---------- */
  const polishForm = $('polishForm'), ghostForm = $('ghostForm');
  function setCat(c, focus) {
    cat = c; lsSet(K.cat, c);
    $('catPolish').setAttribute('aria-selected', String(c === 'polish'));
    $('catGhost').setAttribute('aria-selected', String(c === 'ghostwrite'));
    polishForm.hidden = c !== 'polish'; ghostForm.hidden = c !== 'ghostwrite';
    $('hintMax').textContent = c === 'polish' ? '4' : '3';
    if (c === 'ghostwrite') { gwRender(); if (focus) gwFirstEmpty().focus(); }
    else { grow(draft); if (focus) draft.focus(); }
  }
  $('catPolish').addEventListener('click', () => setCat('polish', true));
  $('catGhost').addEventListener('click', () => setCat('ghostwrite', true));

  /* ---------- Ghostwrite form ---------- */
  const gw = { got: $('gwGot'), to: $('gwTo'), about: $('gwAbout'), details: $('gwDetails') };
  const gwState = { kind: 'chat', tone: {}, length: {} };   // Reply starts on Chat; tone/length remembered per mode + layout
  const TONE_NAMES = { casual: 'Casual', friendly: 'Friendly', polite: 'Polite', formal: 'Formal' };
  const ABOUT = {
    email: ["What's it about?", 'e.g. asking for an extension on my report, I was sick last week'],
    message: ['What do you want to say?', "e.g. tell the group I can't make it Saturday, maybe next week"],
    reply: ['What do you want to say back?', "e.g. yes I'll send it Thursday. Leave empty and I'll suggest a reply"]
  };
  const gwKey = () => gwMode + ':' + ghostFormat(gwMode, { kind: gwState.kind });
  function gwRaw() {
    const f = { kind: gwState.kind, name: lsGet(K.name, '') };
    MODES[gwMode].fields.forEach(k => { f[k] = gw[k].value; });
    const d = defaultsFor(gwMode, f);
    f.tone = gwState.tone[gwKey()] || d.tone;
    f.length = gwState.length[gwKey()] || d.length;
    return f;
  }
  function gwFirstEmpty() {
    const m = MODES[gwMode];
    return gw[m.required.find(k => !gw[k].value.trim()) || m.fields[0]];
  }
  function picks(box, values, names, current, onPick) {
    box.innerHTML = '';
    values.forEach(v => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pick'; b.setAttribute('role', 'radio');
      b.textContent = names[v]; b.setAttribute('aria-checked', String(v === current));
      b.addEventListener('click', () => { onPick(v); gwRender(); });
      box.appendChild(b);
    });
  }
  function gwRender() {
    const m = MODES[gwMode], f = gwRaw();
    $('gwModes').querySelectorAll('.seg-btn').forEach(b => b.setAttribute('aria-checked', String(b.dataset.mode === gwMode)));
    $('gwKind').hidden = gwMode !== 'reply';
    $('gwKind').querySelectorAll('.seg-btn').forEach(b => b.setAttribute('aria-checked', String(b.dataset.kind === gwState.kind)));
    moveThumb($('gwModes')); moveThumb($('gwKind'));
    ghostForm.querySelectorAll('.gw-field').forEach(el => { el.hidden = !m.fields.includes(el.dataset.f); });
    $('gwAboutLabel').innerHTML = esc(ABOUT[gwMode][0]) + (m.required.includes('about') ? '' : ' <em>optional</em>');
    gw.about.placeholder = ABOUT[gwMode][1];
    picks($('gwTone'), tonesFor(gwMode, f), TONE_NAMES, f.tone, v => { gwState.tone[gwKey()] = v; });
    picks($('gwLength'), ['short', 'medium'], { short: 'Short', medium: 'Medium' }, f.length, v => { gwState.length[gwKey()] = v; });
    gwCheck();
    Object.values(gw).forEach(gwGrow);
  }
  // The Email / Message / Reply switch: a highlight that slides to the chosen option.
  function moveThumb(seg) {
    if (seg.hidden || seg.closest('[hidden]')) return;
    let thumb = seg.querySelector('.seg-thumb');
    const first = !thumb;
    if (first) { thumb = document.createElement('span'); thumb.className = 'seg-thumb'; thumb.setAttribute('aria-hidden', 'true'); seg.prepend(thumb); }
    const on = seg.querySelector('[aria-checked="true"]');
    if (!on) return;
    if (first || !thumb.offsetWidth) thumb.classList.add('no-anim');   // first placement jumps straight there
    thumb.style.width = on.offsetWidth + 'px';
    thumb.style.transform = `translateX(${on.offsetLeft - 3}px)`;
    void thumb.offsetWidth; thumb.classList.remove('no-anim');
  }
  window.addEventListener('resize', () => { moveThumb($('gwModes')); moveThumb($('gwKind')); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { moveThumb($('gwModes')); moveThumb($('gwKind')); });
  function gwCheck() {
    const missing = MODES[gwMode].required.filter(k => !gw[k].value.trim());
    gwWrite.disabled = busy || missing.length > 0;
  }
  // Each mode keeps its own answers: switching saves the boxes for the mode you leave and fills in the new one's.
  const gwValues = {};
  function gwSave() { gwValues[gwMode] = Object.fromEntries(Object.keys(gw).map(k => [k, gw[k].value])); }
  function gwLoad() { const v = gwValues[gwMode] || {}; Object.keys(gw).forEach(k => { gw[k].value = v[k] || ''; }); }
  function setGwMode(id, focus) {
    if (id !== gwMode) { gwSave(); gwMode = id; gwLoad(); }
    lsSet(K.gwMode, id); gwRender();
    if (focus) gwFirstEmpty().focus();
  }
  $('gwModes').querySelectorAll('.seg-btn').forEach(b => b.addEventListener('click', () => setGwMode(b.dataset.mode, true)));
  $('gwKind').querySelectorAll('.seg-btn').forEach(b => b.addEventListener('click', () => { gwState.kind = b.dataset.kind; gwRender(); }));
  // Boxes grow with what you type (the +2 covers their border, so no scroll arrows appear).
  function gwGrow(el) { if (el.tagName !== 'TEXTAREA' || el.closest('[hidden]')) return; el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; }
  Object.values(gw).forEach(el => el.addEventListener('input', () => { gwCheck(); gwGrow(el); }));
  $('gwClear').addEventListener('click', () => {
    typingJob++;
    Object.values(gw).forEach(el => { el.value = ''; });
    resetLetter(); gwRender(); gwFirstEmpty().focus();
  });

  /* ---------- Placeholders like [YOUR NAME] are highlighted until you type over them ---------- */
  const PLACEHOLDER = /\[[A-Z0-9][A-Z0-9 '’&\/.,-]{0,40}\]/g;
  const esc = (s) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function renderMarks() {
    const t = output.value;
    outMarks.innerHTML = PLACEHOLDER.test(t) ? esc(t).replace(PLACEHOLDER, m => `<mark>${m}</mark>`) + '\n' : '';
    PLACEHOLDER.lastIndex = 0;
  }
  const blanksLeft = () => [...new Set([...(subjectOut.value + '\n' + output.value).matchAll(PLACEHOLDER)].map(m => m[0]))];
  function setSubject(s) { subjectOut.value = s || ''; subjectRow.hidden = !s; }
  function resetLetter() {
    output.value = ''; grow(output); renderMarks(); setSubject('');
    showChanges([]); showError(''); hideSeal(); hideLetter();
  }

  /* ---------- Mode menu ---------- */
  const checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
  MODE_IDS.forEach((id) => {
    const m = MODES[id];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'menu-item'; b.dataset.mode = id; b.setAttribute('role', 'menuitemradio');
    b.innerHTML = `<span class="mi-title">${m.title}</span><span class="mi-desc">${m.desc}</span><span class="mi-check">${checkSvg}</span>`;
    b.addEventListener('click', () => { setMode(id); closeMenu(); draft.focus(); });
    modeMenu.appendChild(b);
  });
  const foot = document.createElement('div');
  foot.className = 'menu-foot';
  foot.innerHTML = 'Shortcut: <kbd>Alt</kbd> + <kbd>1</kbd> to <kbd>4</kbd>';
  modeMenu.appendChild(foot);

  function setMode(id) {
    mode = id; lsSet(K.mode, id);
    $('modeName').textContent = MODES[id].title;
    modeMenu.querySelectorAll('.menu-item').forEach(b => b.setAttribute('aria-checked', String(b.dataset.mode === id)));
  }
  function openMenu() {
    // Open downward, but flip upward if it would run past the bottom of the page or screen
    // (otherwise the page grows and the footer looks like it jumps up).
    const pageBottom = document.documentElement.scrollHeight - window.scrollY;
    modeMenu.classList.remove('up');
    modeMenu.classList.add('open'); modeBtn.setAttribute('aria-expanded', 'true');
    const r = modeMenu.getBoundingClientRect(), b = modeBtn.getBoundingClientRect();
    if (r.bottom > Math.min(window.innerHeight, pageBottom) - 8 && b.top > window.innerHeight - b.bottom) modeMenu.classList.add('up');
    const cur = modeMenu.querySelector('[aria-checked="true"]'); if (cur) cur.focus();
  }
  function closeMenu() { modeMenu.classList.remove('open'); modeBtn.setAttribute('aria-expanded', 'false'); }
  modeBtn.addEventListener('click', (e) => { e.stopPropagation(); modeMenu.classList.contains('open') ? closeMenu() : openMenu(); });
  document.addEventListener('click', (e) => { if (!modeMenu.contains(e.target) && !modeBtn.contains(e.target)) closeMenu(); });
  modeMenu.addEventListener('keydown', (e) => {
    const items = [...modeMenu.querySelectorAll('.menu-item')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  setMode(mode);

  /* ---------- Text boxes (draft is NOT saved between visits) ---------- */
  function grow(el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }
  draft.value = '';
  const countWords = (t) => (t.trim().match(/\S+/g) || []).length;
  function onDraftChange() {
    const n = countWords(draft.value);
    $('draftCount').textContent = `${n} word${n === 1 ? '' : 's'}`;
    fixBtn.disabled = busy || !draft.value.trim();
    grow(draft);
  }
  draft.addEventListener('input', onDraftChange);
  output.addEventListener('input', () => { grow(output); renderMarks(); });
  onDraftChange();
  setCat(cat, false);   // open the tab used last time

  $('clearBtn').addEventListener('click', () => {
    typingJob++;
    draft.value = ''; onDraftChange(); resetLetter(); draft.focus();
  });

  /* ---------- UI state ---------- */
  function setBusy(on) {
    busy = on;
    fixBtn.disabled = on || !draft.value.trim(); $('redoBtn').disabled = on;
    fixBtn.classList.toggle('is-busy', on);
    gwCheck(); gwWrite.classList.toggle('is-busy', on);
    outCard.classList.toggle('busy', on);
  }
  // The letter stays hidden until there's something to show, then feeds out like paper.
  const letterSlot = $('letterSlot');
  letterSlot.addEventListener('animationend', () => letterSlot.classList.remove('feeding'));
  function showLetter(animate) {
    if (!letterSlot.hidden) return;
    letterSlot.hidden = false;
    if (animate && !reducedMotion) {
      letterSlot.classList.remove('feeding'); void letterSlot.offsetWidth; letterSlot.classList.add('feeding');
    }
    // Bring it into view on smaller screens once it has room.
    setTimeout(() => {
      const r = outCard.getBoundingClientRect();
      if (r.bottom > window.innerHeight) outCard.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
    }, reducedMotion ? 0 : 300);
  }
  function hideLetter() { letterSlot.hidden = true; letterSlot.classList.remove('feeding'); }
  function showError(msg) { errorBox.classList.remove('limit'); errorBox.textContent = msg; errorBox.classList.toggle('show', !!msg); }
  // Out of shared letters (or none on this copy of the site): getting your own free key comes first, "tomorrow" second.
  function showLimit(kind) {
    const head = {
      visitor: "That's all your shared letters for today.",
      shared: "Today's shared letters are all used up.",
      unavailable: "Shared letters aren't available here."
    }[kind] || "Shared letters aren't available right now.";
    errorBox.textContent = '';
    errorBox.classList.add('show', 'limit');
    const h = document.createElement('p'); h.className = 'limit-head'; h.textContent = head;
    const p = document.createElement('p'); p.className = 'limit-body';
    p.textContent = 'Add your own free Google key and keep writing straight away. It takes about a minute, and your draft stays right here.';
    const row = document.createElement('div'); row.className = 'limit-row';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn primary'; b.textContent = 'Get my free key';
    b.addEventListener('click', () => { runAfterSave = true; openKeyGuide(); });
    row.appendChild(b);
    if (kind !== 'unavailable') {
      const later = document.createElement('span'); later.className = 'limit-later'; later.textContent = 'or come back tomorrow';
      row.appendChild(later);
    }
    errorBox.append(h, p, row);
  }
  function showChanges(list) {
    changesBox.innerHTML = '';
    const items = (list || []).filter(Boolean).slice(0, 5);
    if (items.length) {
      const l = document.createElement('span'); l.className = 'label'; l.textContent = 'Edits'; changesBox.appendChild(l);
      items.forEach(c => { const s = document.createElement('span'); s.className = 'chip'; s.textContent = c; changesBox.appendChild(s); });
    }
    changesBox.classList.toggle('show', items.length > 0);
  }
  const postage = document.querySelector('.postage');
  postage.addEventListener('animationend', () => postage.classList.remove('stamp'));
  const OFFICIAL_SITE = 'https://tv.violet-evergarden.jp/';
  const REPO_SITE = 'https://github.com/asyuvki/auto-memory-doll';
  // The Violet stamp opens the official site; the Calmity polaroid (easter egg) opens the project on GitHub.
  function openOfficial() {
    if (!postage.classList.contains('show')) return;
    window.open(postage.classList.contains('calm') ? REPO_SITE : OFFICIAL_SITE, '_blank', 'noopener');
  }
  postage.addEventListener('click', openOfficial);
  postage.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openOfficial(); } });
  // Easter egg: the "yo calm" letter gets the Calmity photo instead of the Violet stamp (it links to GitHub instead).
  const STAMP = { src: postage.getAttribute('src'), alt: postage.alt, title: postage.title };
  function setPostage(calm) {
    postage.classList.toggle('calm', calm);
    postage.src = calm ? 'assets/decals/calm.png' : STAMP.src;
    postage.alt = calm ? 'Calmity, links to Auto Memory Doll on GitHub' : STAMP.alt;
    postage.title = calm ? 'Auto Memory Doll on GitHub' : STAMP.title;
  }
  const isYoCalm = t => t.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim() === 'yo calm';
  function hideSeal() { seal.classList.remove('show', 'stamp'); postage.classList.remove('show', 'stamp'); postage.tabIndex = -1; }
  function showPostage(animate) {
    postage.classList.remove('show', 'stamp');
    void postage.getBoundingClientRect();
    postage.classList.add('show');
    postage.tabIndex = 0;
    if (animate) {
      if (!reducedMotion) postage.classList.add('stamp');
      if (sfxOn()) setTimeout(() => SND.stamp.play(0.8), reducedMotion ? 0 : 180);
    }
  }
  // Wax seal first, then the postage stamp once the seal has landed.
  function stampSeal(animate) {
    hideSeal();
    void seal.getBoundingClientRect();
    seal.classList.add('show');
    if (!animate) { showPostage(false); return; }
    if (!reducedMotion) seal.classList.add('stamp');
    if (sfxOn()) setTimeout(() => SND.stamp.play(), reducedMotion ? 0 : 200);
    const job = typingJob;
    setTimeout(() => { if (job === typingJob) showPostage(true); }, reducedMotion ? 120 : 380);
  }
  let toastTimer;
  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms || 1600);
  }

  /* Auto-scroll: while a letter is being written, keep its end in view so you can read it as it types.
     Stops for the rest of that letter as soon as you scroll yourself, and never pushes the top of the letter off-screen. */
  let autoFollow = false;
  function followLetter(smooth) {
    if (!autoFollow || letterSlot.hidden) return;
    const slot = letterSlot.getBoundingClientRect(), card = outCard.getBoundingClientRect();
    const d = Math.min(slot.bottom + 24 - window.innerHeight, card.top - 16);
    if (d > 1) window.scrollTo({ top: window.scrollY + d, behavior: smooth && !reducedMotion ? 'smooth' : 'auto' });
  }
  const stopFollow = () => { autoFollow = false; };
  window.addEventListener('wheel', stopFollow, { passive: true });
  window.addEventListener('touchmove', stopFollow, { passive: true });
  window.addEventListener('keydown', e => { if (['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key) && e.target === document.body) stopFollow(); });

  /* Types the letter out with typewriter clicks, rings when done, then stamps the seal. */
  function typeOut(text, onDone) {
    const job = ++typingJob;
    if (reducedMotion || !text) { output.value = text; grow(output); renderMarks(); followLetter(true); onDone(); return; }
    const total = Math.min(900, 14 * text.length + 200);
    const start = performance.now();
    let lastClick = 0;
    function frame(now) {
      if (job !== typingJob) return;
      const p = Math.min(1, (now - start) / total);
      output.value = text.slice(0, Math.ceil(p * text.length));
      grow(output); renderMarks();
      followLetter(false);
      if (sfxOn() && now - lastClick > 55 + Math.random() * 25) { SND.type.play(0.8 + Math.random() * 0.4); lastClick = now; }
      if (p < 1) requestAnimationFrame(frame); else onDone();
    }
    requestAnimationFrame(frame);
  }
  function finishLetter(changes) {
    showChanges(changes);
    followLetter(true);   // the edit chips under the letter come into view too
    if (!sfxOn()) { stampSeal(true); return; }
    // Ring + carriage slide, then the stamp right as the slide finishes (~1.1s into Finish.mp3),
    // so the seal lands on the carriage's final clunk instead of after a pause.
    const job = typingJob;
    SND.finish.play();
    setTimeout(() => { if (job === typingJob) stampSeal(true); }, 1100);
  }

  async function run() {
    if (busy) return;
    // Polish edits the draft; Ghostwrite writes from the form answers.
    let input, m;
    if (cat === 'ghostwrite') {
      m = gwMode;
      const c = cleanFields(m, gwRaw());
      if (c.error) { gwFirstEmpty().focus(); return; }
      input = c.fields;
    } else {
      m = mode;
      input = draft.value.trim();
      if (!input) { draft.focus(); return; }
    }
    typingJob++;
    showError(''); showChanges([]); hideSeal(); setSubject(''); output.value = ''; renderMarks(); setBusy(true); showLetter(true);
    autoFollow = true;
    copyWarned = false;
    const calm = cat === 'polish' && isYoCalm(input);
    setPostage(calm);
    if (calm) {
      // Easter egg: no call to Gemini, no letter used, not saved to Past Letters.
      setTimeout(() => { setBusy(false); typeOut('wassup', () => finishLetter([])); }, 500);
      return;
    }
    try {
      const r = await write(input, m);
      setBusy(false);
      setSubject(r.subject);
      typeOut(r.output, () => finishLetter(r.changes));
      addHistory(cat === 'ghostwrite'
        ? { t: Date.now(), mode: m, fields: input, subject: r.subject, output: r.output, changes: [] }
        : { t: Date.now(), mode: m, input, output: r.output, changes: r.changes });
      if (typeof r.left === 'number' && r.left <= 3) {
        setTimeout(() => toast(r.left === 0 ? 'That was your last shared letter today' : `${r.left} shared letter${r.left === 1 ? '' : 's'} left today`), 2600);
      }
    } catch (e) {
      setBusy(false);
      if (e instanceof LimitError) showLimit(e.kind);
      else showError(e instanceof TypeError ? 'Couldn\'t reach Gemini. Check your internet connection.' : (e.message || 'Something went wrong.'));
    }
  }
  fixBtn.addEventListener('click', run);
  gwWrite.addEventListener('click', run);
  $('redoBtn').addEventListener('click', run);

  /* ---------- Copy ---------- */
  async function copyText(t, el) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) {
      // Older browsers: copy by selecting text in a box (a temporary one if el isn't a text box).
      const box = el && el.select ? el : document.body.appendChild(Object.assign(document.createElement('textarea'), { value: t }));
      box.select(); document.execCommand('copy');
      if (box === el) el.setSelectionRange(0, 0); else box.remove();
    }
  }
  // Blanks like [DATE] still in the letter? Say so first; a second press copies anyway.
  let copyWarned = false;
  $('copyBtn').addEventListener('click', async () => {
    const t = output.value;
    if (!t) return;
    const left = blanksLeft();
    if (left.length && !copyWarned) {
      copyWarned = true;
      const list = left.slice(0, 3).join(', ') + (left.length > 3 ? '…' : '');
      toast(`${left.length} blank${left.length === 1 ? '' : 's'} left: ${list}. Press Copy again to copy anyway.`, 3600);
      return;
    }
    copyWarned = false;
    await copyText(t, output);
    $('copyLabel').textContent = 'Copied';
    toast(subjectRow.hidden ? 'Letter copied' : 'Email copied (the subject has its own copy button)');
    setTimeout(() => { $('copyLabel').textContent = 'Copy'; }, 1500);
  });
  output.addEventListener('input', () => { copyWarned = false; });
  $('copySubject').addEventListener('click', async () => {
    if (!subjectOut.value.trim()) return;
    await copyText(subjectOut.value.trim(), subjectOut);
    toast('Subject copied');
  });

  /* ---------- Keyboard shortcuts ---------- */
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    if (pageOpen) { if (e.key === 'Escape') pageEscape(e); return; }   // the writing shortcuts sleep while a page is open
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
    if (e.altKey && ['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      if (cat === 'polish') setMode(MODE_IDS[+e.key - 1]);
      else if (+e.key <= 3) setGwMode(CATEGORIES.ghostwrite.modes[+e.key - 1], false);
    }
    if (e.key === 'Escape') closeMenu();
  });

  /* ---------- Settings: every change applies and saves straight away ---------- */
  function fillModelSelect(list, selected) {
    const names = Array.from(new Set([selected, ...list].filter(Boolean)));
    modelSelect.innerHTML = '';
    names.forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; modelSelect.appendChild(o); });
    modelSelect.value = selected;
  }
  async function refreshModels(autoPick) {
    const key = keyInput.value.trim();
    if (!key) { modelHint.textContent = 'Add your API key first.'; return; }
    modelHint.textContent = 'Checking available models...';
    try {
      const list = await fetchModels(key);
      if (!list.length) { modelHint.textContent = 'No suitable models found for this key.'; return; }
      lsSet(K.models, JSON.stringify(list));
      const pick = autoPick || !list.includes(modelSelect.value) ? list[0] : modelSelect.value;
      fillModelSelect(list, pick);
      lsSet(K.model, pick);
      modelHint.textContent = `Key works. Using ${pick}.`;
    } catch (e) {
      modelHint.textContent = e instanceof TypeError ? 'Couldn\'t reach Google. Check your internet connection.' : e.message;
    }
  }
  const volInput = $('volInput');
  let nameChanged = false;
  function openSettings(first) {
    closeMenu();
    $('welcome').hidden = !first;
    keyInput.value = lsGet(K.key, '');
    keyInput.type = 'password'; $('toggleKey').textContent = 'Show';
    nameInput.value = lsGet(K.name, '');
    nameChanged = false;
    $('sfxInput').checked = lsGet(K.sfx, '1') === '1';
    $('keysInput').checked = lsGet(K.keys, '1') === '1';
    $('uiInput').checked = lsGet(K.ui, '1') === '1';
    $('cursorInput').checked = lsGet(K.cursor, '1') === '1';
    $('petalsInput').checked = lsGet(K.petals, '1') === '1';
    $('motionInput').checked = reducedMotion;
    $('themeInput').checked = isLight();
    volInput.value = lsGet(K.vol, '60'); $('volVal').textContent = volInput.value + '%';
    let saved = [];
    try { saved = JSON.parse(lsGet(K.models, '[]')) || []; } catch (e) {}
    fillModelSelect(saved, currentModel());
    modelHint.textContent = 'Only used with your own key. The cheapest "Flash-Lite" model is picked automatically.';
    settingsDlg.showModal();
    if (first || !keyInput.value) keyInput.focus(); else $('doneSettings').focus();
  }
  $('settingsBtn').addEventListener('click', () => openSettings(false));
  $('doneSettings').addEventListener('click', () => settingsDlg.close());
  // Closing (Done, Esc or a click outside): retype the greeting if the name changed, and carry on a waiting letter.
  settingsDlg.addEventListener('close', () => {
    if (nameChanged) { nameChanged = false; typeGreeting(false); }
    if (keyGuideDlg.open) return;   // just switched to the key guide: keep the letter waiting
    const resume = runAfterSave && !!lsGet(K.key, '');
    runAfterSave = false;
    if (resume) run();
  });
  settingsDlg.addEventListener('click', (e) => { if (e.target === settingsDlg) settingsDlg.close(); });   // the dark area around it
  $('toggleKey').addEventListener('click', () => {
    const show = keyInput.type === 'password';
    keyInput.type = show ? 'text' : 'password';
    $('toggleKey').textContent = show ? 'Hide' : 'Show';
  });
  $('refreshModels').addEventListener('click', () => refreshModels(false));
  keyInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); keyInput.blur(); } });
  keyInput.addEventListener('change', () => {
    const key = keyInput.value.trim();
    if (key) { lsSet(K.key, key); refreshModels(true); toast('Key saved'); }
    else { lsDel(K.key); modelHint.textContent = 'Key removed. Letters use the free shared key again.'; }
  });
  modelSelect.addEventListener('change', () => { if (modelSelect.value) lsSet(K.model, modelSelect.value); });
  nameInput.addEventListener('input', () => { lsSet(K.name, nameInput.value.trim()); nameChanged = true; });
  nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); nameInput.blur(); } });
  // On/off switches: [saved setting, what to update when it changes]
  const SWITCHES = {
    sfxInput: [K.sfx], keysInput: [K.keys], uiInput: [K.ui],
    cursorInput: [K.cursor, applyCursor], petalsInput: [K.petals, applyPetals]
  };
  Object.entries(SWITCHES).forEach(([id, [key, apply]]) => {
    $(id).addEventListener('change', () => { lsSet(key, $(id).checked ? '1' : '0'); if (apply) apply(); });
  });
  $('themeInput').addEventListener('change', () => {
    const light = $('themeInput').checked;
    applyTheme(light); lsSet(K.theme, light ? 'light' : 'dark');
  });
  $('motionInput').addEventListener('change', () => {
    const on = $('motionInput').checked;
    lsSet(K.motion, on === deviceReduce ? '' : on ? '1' : '0');   // matching the device again means "follow the device"
    applyMotion();
  });
  volInput.addEventListener('input', () => { $('volVal').textContent = volInput.value + '%'; lsSet(K.vol, volInput.value); });
  volInput.addEventListener('change', () => uiSound('click'));   // a tap at the new volume
  $('clearData').addEventListener('click', async () => {
    const ok = await askConfirm({
      title: 'Clear all your data?',
      text: 'This removes your key, your name, all past letters (starred ones too) and your settings from this browser. It can\'t be undone.',
      yes: 'Clear everything'
    });
    if (!ok.yes) return;
    Object.values(K).forEach(lsDel);
    location.replace(location.pathname + location.search);   // start fresh
  });

  /* ---------- "Are you sure?" box: resolves to { yes, checked } ---------- */
  const confirmDlg = $('confirmDlg');
  function askConfirm({ title, text, yes, check }) {
    $('confirmTitle').textContent = title;
    $('confirmText').textContent = text;
    $('confirmYes').textContent = yes;
    $('confirmCheckRow').hidden = !check;
    $('confirmCheck').checked = false;
    if (check) $('confirmCheckText').textContent = check;
    confirmDlg.returnValue = '';
    confirmDlg.showModal();
    $('confirmNo').focus();
    return new Promise(resolve => confirmDlg.addEventListener('close', () => {
      resolve({ yes: confirmDlg.returnValue === 'yes', checked: $('confirmCheck').checked });
    }, { once: true }));
  }
  $('confirmYes').addEventListener('click', () => confirmDlg.close('yes'));
  $('confirmNo').addEventListener('click', () => confirmDlg.close('no'));

  /* ---------- Past Letters page: list + reading pane, search, filter, star, delete ---------- */
  const lettersList = $('lettersList'), lettersRead = $('lettersRead'), lettersLayout = $('lettersLayout'), lettersSearch = $('lettersSearch');
  let letterFilter = 'all', selectedT = null;
  const narrow = () => matchMedia('(max-width: 820px)').matches;
  const ICON = {
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>',
    bin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>'
  };
  const modeTitle = (m) => (MODES[m] || {}).title || m;
  const kindOf = (item) => isGhost(item.mode) ? item.mode : 'polish';
  const FIELD_NAMES = { got: 'The message you got', to: 'Who it\'s for', about: 'What it\'s about', details: 'Important details' };
  function searchText(item) {
    const f = item.fields || {};
    return [item.input, item.subject, item.output, f.got, f.to, f.about, f.details].filter(Boolean).join('\n').toLowerCase();
  }
  function visibleLetters() {
    const q = lettersSearch.value.trim().toLowerCase();
    return getHistory().filter(item => (letterFilter === 'all' || kindOf(item) === letterFilter) && (!q || searchText(item).includes(q)));
  }
  function dayGroup(t) {
    const d = new Date(t), now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (t >= start) return 'Today';
    if (t >= start - 864e5) return 'Yesterday';
    if (t >= start - 6 * 864e5) return 'Earlier this week';
    return d.getFullYear() === now.getFullYear() ? d.toLocaleDateString([], { month: 'long' }) : d.toLocaleDateString([], { month: 'long', year: 'numeric' });
  }
  const timeOf = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateOf = (t) => new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  function iconBtn(cls, title, svg, onClick) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'icon-btn ' + cls; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = svg;
    b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    return b;
  }
  function renderLetters() {
    const all = getHistory(), list = visibleLetters();
    lettersList.innerHTML = '';
    const starred = all.filter(x => x.star).length;
    $('lettersCount').textContent = all.length ? `${all.length} letter${all.length === 1 ? '' : 's'}${starred ? ` · ${starred} starred` : ''}` : '';
    $('clearHistory').hidden = !all.length;
    if (!list.length) {
      const p = document.createElement('p'); p.className = 'empty';
      p.textContent = all.length ? 'No letters match.' : 'No letters yet';
      lettersList.appendChild(p);
    }
    let group = null;
    const head = (txt) => { const h = document.createElement('div'); h.className = 'l-group'; h.textContent = txt; lettersList.appendChild(h); };
    [...list.filter(x => x.star), ...list.filter(x => !x.star)].forEach(item => {
      const g = item.star ? 'Starred' : dayGroup(item.t);
      if (g !== group) { group = g; head(g); }
      const row = document.createElement('div');
      row.className = 'l-item'; row.setAttribute('role', 'listitem');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'l-open';
      const meta = document.createElement('span'); meta.className = 'h-meta';
      meta.textContent = `${modeTitle(item.mode)} · ${g === 'Today' || g === 'Yesterday' ? timeOf(item.t) : dateOf(item.t)}`;
      const txt = document.createElement('span'); txt.className = 'h-text';
      txt.textContent = item.subject || item.output;
      b.append(meta, txt);
      b.addEventListener('click', () => selectLetter(item.t, true));
      const star = iconBtn('l-star' + (item.star ? ' on' : ''), item.star ? 'Unstar' : 'Star', ICON.star, () => { toggleStar(item.t); renderLetters(); });
      star.setAttribute('aria-pressed', String(!!item.star));
      const del = iconBtn('l-del', 'Delete letter', ICON.bin, () => removeLetter(item.t));
      row.append(b, star, del);
      lettersList.appendChild(row);
    });
    if (!list.some(x => x.t === selectedT)) selectedT = !narrow() && list.length ? [...list.filter(x => x.star), ...list.filter(x => !x.star)][0].t : null;
    markSelected();
    renderReader();
  }
  function markSelected() {
    const order = visibleLetters();
    const sorted = [...order.filter(x => x.star), ...order.filter(x => !x.star)];
    lettersList.querySelectorAll('.l-item').forEach((row, i) => {
      const on = !!(sorted[i] && sorted[i].t === selectedT);
      row.classList.toggle('on', on);   // the highlight covers the whole row, star and bin included
      row.querySelector('.l-open').setAttribute('aria-current', String(on));
    });
  }
  function selectLetter(t, fromClick) {
    selectedT = t;
    markSelected(); renderReader();
    if (narrow()) { lettersLayout.classList.add('reading'); window.scrollTo(0, 0); }
    else if (fromClick && lettersRead.getBoundingClientRect().top < 0) lettersRead.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'auto' : 'smooth' });
  }
  function backToList() { lettersLayout.classList.remove('reading'); }
  function removeLetter(t) {
    deleteLetter(t);
    if (selectedT === t) { selectedT = null; backToList(); }
    renderLetters(); toast('Letter deleted');
  }
  // The reading pane: the letter on paper, with its draft or answers tucked above it.
  function renderReader() {
    lettersRead.innerHTML = '';
    const item = getHistory().find(x => x.t === selectedT);
    if (!item) {
      lettersRead.classList.add('is-empty');
      const p = document.createElement('p'); p.className = 'read-empty';
      p.textContent = getHistory().length ? 'Pick a letter to read it here.' : 'Your letters will appear here once you write one.';
      lettersRead.appendChild(p);
      return;
    }
    lettersRead.classList.remove('is-empty');
    const headEl = document.createElement('div'); headEl.className = 'letter-head read-head';
    const back = iconBtn('read-back', 'All letters', ICON.back, backToList);
    const label = document.createElement('span'); label.className = 'label';
    label.textContent = `${modeTitle(item.mode)} · ${dateOf(item.t)}`;
    const actions = document.createElement('div'); actions.className = 'head-actions';
    const star = iconBtn('l-star' + (item.star ? ' on' : ''), item.star ? 'Unstar' : 'Star', ICON.star, () => { toggleStar(item.t); renderLetters(); });
    star.setAttribute('aria-pressed', String(!!item.star));
    const del = iconBtn('l-del', 'Delete letter', ICON.bin, () => removeLetter(item.t));
    const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'btn ghost'; edit.innerHTML = ICON.pen + ' Open in editor';
    edit.addEventListener('click', () => restoreLetter(item));
    const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'btn primary'; copy.innerHTML = ICON.copy + ' Copy';
    copy.addEventListener('click', async () => { await copyText(item.output); toast(item.subject ? 'Letter copied (the subject has its own copy button)' : 'Letter copied'); });
    actions.append(star, del, edit, copy);
    headEl.append(back, label, actions);
    lettersRead.appendChild(headEl);

    // Your input: the Polish draft, or the Ghostwrite answers
    const src = document.createElement('details'); src.className = 'read-source';
    const sum = document.createElement('summary');
    sum.textContent = 'Your input';
    src.appendChild(sum);
    if (item.fields) {
      const dl = document.createElement('dl');
      const f = item.fields;
      ['got', 'to', 'about', 'details'].forEach(k => { if (f[k]) { const dt = document.createElement('dt'); dt.textContent = FIELD_NAMES[k]; const dd = document.createElement('dd'); dd.textContent = f[k]; dl.append(dt, dd); } });
      const opts = [f.kind && item.mode === 'reply' ? (f.kind === 'email' ? 'Email' : 'Chat') : '', f.tone ? f.tone[0].toUpperCase() + f.tone.slice(1) : '', f.length ? f.length[0].toUpperCase() + f.length.slice(1) : ''].filter(Boolean).join(' · ');
      if (opts) { const dt = document.createElement('dt'); dt.textContent = 'Options'; const dd = document.createElement('dd'); dd.textContent = opts; dl.append(dt, dd); }
      src.appendChild(dl);
    } else {
      const p = document.createElement('p'); p.textContent = item.input || '(not saved)'; src.appendChild(p);
    }
    lettersRead.appendChild(src);

    if (item.subject) {
      const row = document.createElement('div'); row.className = 'subject-row read-subject';
      const l = document.createElement('span'); l.className = 'label'; l.textContent = 'Subject';
      const v = document.createElement('span'); v.className = 'read-subject-text'; v.textContent = item.subject;
      const c = iconBtn('', 'Copy subject', ICON.copy, async () => { await copyText(item.subject); toast('Subject copied'); });
      row.append(l, v, c);
      lettersRead.appendChild(row);
    }
    const body = document.createElement('div'); body.className = 'read-body';
    body.innerHTML = esc(item.output).replace(PLACEHOLDER, m => `<mark>${m}</mark>`);
    PLACEHOLDER.lastIndex = 0;
    lettersRead.appendChild(body);
    if (item.changes && item.changes.length) {
      const ch = document.createElement('div'); ch.className = 'changes show';
      const l = document.createElement('span'); l.className = 'label'; l.textContent = 'Edits'; ch.appendChild(l);
      item.changes.slice(0, 5).forEach(c => { const s = document.createElement('span'); s.className = 'chip'; s.textContent = c; ch.appendChild(s); });
      lettersRead.appendChild(ch);
    }
  }
  // Open in editor: back to writing with the draft or answers filled in and the letter shown.
  function restoreLetter(item) {
    closePage();
    typingJob++;
    if (item.fields && isGhost(item.mode)) {
      gwSave();   // keep what was in the current mode's boxes
      gwMode = item.mode; lsSet(K.gwMode, item.mode);
      Object.keys(gw).forEach(k => { gw[k].value = item.fields[k] || ''; });
      gwState.kind = item.fields.kind || 'chat';
      const key = gwKey();
      gwState.tone[key] = item.fields.tone; gwState.length[key] = item.fields.length;
      setCat('ghostwrite', false);
    } else {
      draft.value = item.input || ''; onDraftChange();
      if (MODE_IDS.includes(item.mode)) setMode(item.mode);
      setCat('polish', false);
    }
    output.value = item.output; grow(output); renderMarks(); setSubject(item.subject); copyWarned = false; setPostage(false);
    showChanges(item.changes); showError(''); showLetter(true); stampSeal(false);
    setTimeout(() => outCard.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' }), 80);
  }
  lettersSearch.addEventListener('input', renderLetters);
  $('lettersFilter').querySelectorAll('.pick').forEach(b => b.addEventListener('click', () => {
    letterFilter = b.dataset.f;
    $('lettersFilter').querySelectorAll('.pick').forEach(x => x.setAttribute('aria-checked', String(x === b)));
    renderLetters();
  }));
  $('clearHistory').addEventListener('click', async () => {
    const h = getHistory(), starred = h.filter(x => x.star).length;
    const ok = await askConfirm({
      title: 'Clear all letters?',
      text: starred ? `This deletes your past letters from this browser. Your ${starred} starred letter${starred === 1 ? ' is' : 's are'} kept unless you tick the box.` : 'This deletes all your past letters from this browser. It can\'t be undone.',
      yes: 'Clear letters',
      check: starred ? 'Delete starred letters too' : ''
    });
    if (!ok.yes) return;
    saveHistory(ok.checked ? [] : h.filter(x => x.star));
    selectedT = null; backToList(); renderLetters();
    toast('Letters cleared');
  });

  /* ---------- Info page: contents sidebar that follows your place ---------- */
  const infoSecs = [...document.querySelectorAll('.info-sec')];
  function markInfo(sec) {
    $('infoNav').querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.sec === sec));
    $('infoJump').value = sec;
  }
  // While a contents click is still scrolling, the clicked section keeps the highlight: the sections passed on the way
  // don't take it over, so clicking back and forth doesn't flicker. Scrolling yourself (wheel, touch, keys) frees it.
  let infoLock = null, lockTimer = 0;
  const releaseInfo = () => { infoLock = null; clearTimeout(lockTimer); };
  const holdInfo = (ms) => { clearTimeout(lockTimer); lockTimer = setTimeout(releaseInfo, ms); };
  function goInfo(sec, smooth) {
    const el = $('info-' + sec); if (!el) return;
    history.replaceState(null, '', '#info/' + sec);
    infoLock = sec; holdInfo(400);   // freed once the scroll has been still for a moment
    el.scrollIntoView({ block: 'start', behavior: smooth && !reducedMotion ? 'smooth' : 'auto' });
    markInfo(sec);
  }
  window.addEventListener('scroll', () => { if (infoLock) holdInfo(160); }, { passive: true });
  ['wheel', 'touchstart'].forEach(ev => window.addEventListener(ev, releaseInfo, { passive: true }));
  window.addEventListener('keydown', (e) => { if (['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Home', 'End', ' '].includes(e.key)) releaseInfo(); });
  document.querySelectorAll('#infoPage a[href^="#info/"]').forEach(a => a.addEventListener('click', (e) => {
    e.preventDefault();
    const sec = a.getAttribute('href').split('/')[1];
    goInfo(sec, true);
  }));
  $('infoJump').addEventListener('change', () => goInfo($('infoJump').value, true));
  if ('IntersectionObserver' in window) {
    const seen = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => seen.set(en.target, en.isIntersecting));
      const first = infoSecs.find(s => seen.get(s));
      if (first && !infoLock && !atBottom()) markInfo(first.dataset.sec);
    }, { rootMargin: '-15% 0px -70% 0px' });
    infoSecs.forEach(s => io.observe(s));
  }
  // The last section is too short to reach the band above, so the very bottom of the page counts as it.
  const atBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  window.addEventListener('scroll', () => { if (pageOpen === 'info' && !infoLock && atBottom()) markInfo(infoSecs[infoSecs.length - 1].dataset.sec); }, { passive: true });
  $('infoKeyGuide').addEventListener('click', openKeyGuide);

  /* ---------- Pages: Past Letters (#letters) and Info (#info) open over the writing desk ---------- */
  const PAGES = { letters: [$('lettersPage'), 'Past Letters', $('historyBtn')], info: [$('infoPage'), 'Info', $('infoBtn')] };
  const mainWrap = document.querySelector('main.wrap');
  let pageOpen = null, writeScroll = 0;
  function route() {
    const [name, sec] = location.hash.replace(/^#/, '').split('/');
    const next = PAGES[name] ? name : null;
    if (next !== pageOpen) {
      if (!pageOpen) writeScroll = window.scrollY;
      closeAllDialogs(); closeMenu();
      pageOpen = next;
      document.body.classList.toggle('on-page', !!next);
      mainWrap.hidden = !!next;
      $('peekTypewriter').classList.toggle('here', !next);
      $('peekLetter').classList.toggle('here', next === 'letters');
      $('peekBook').classList.toggle('here', next === 'info');
      Object.entries(PAGES).forEach(([n, [el, , btn]]) => {
        el.hidden = n !== next;
        if (n === next) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
      });
      document.title = next ? `${PAGES[next][1]} · Auto Memory Doll` : 'Auto Memory Doll';
      if (next === 'letters') { backToList(); renderLetters(); }
      if (next) { window.scrollTo(0, 0); PAGES[next][0].querySelector('.page-title').focus({ preventScroll: true }); }
      else {
        // Back at the desk: everything was hidden, so re-measure the boxes and return to where you were.
        if (cat === 'ghostwrite') gwRender(); else grow(draft);
        grow(output); renderMarks();
        window.scrollTo(0, writeScroll);
      }
    }
    if (next === 'info') {
      if (sec && $('info-' + sec)) goInfo(sec, false);
      else markInfo('about');
    }
  }
  function closePage() {
    if (!pageOpen) return;
    history.replaceState(null, '', location.pathname + location.search);
    route();
  }
  function pageEscape(e) {
    if (pageOpen === 'letters' && lettersLayout.classList.contains('reading')) { backToList(); return; }
    if (e.target === lettersSearch && lettersSearch.value) { lettersSearch.value = ''; renderLetters(); return; }
    closePage();
  }
  window.addEventListener('hashchange', route);
  document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', closePage));
  function openHistory() { location.hash = 'letters'; }
  function openInfo(sec) { location.hash = 'info' + (typeof sec === 'string' ? '/' + sec : ''); }
  $('historyBtn').addEventListener('click', () => { if (pageOpen === 'letters') closePage(); else openHistory(); });
  $('infoBtn').addEventListener('click', () => { if (pageOpen === 'info') closePage(); else openInfo(); });

  /* ---------- Key guide ---------- */
  const keyGuideDlg = $('keyGuideDlg');
  function openKeyGuide() { closeAllDialogs(); closeMenu(); keyGuideDlg.showModal(); }
  $('closeKeyGuide').addEventListener('click', () => { runAfterSave = false; keyGuideDlg.close(); });
  $('guideToSettings').addEventListener('click', () => { const resume = runAfterSave; keyGuideDlg.close(); openSettings(resume); });
  keyGuideDlg.addEventListener('cancel', () => { runAfterSave = false; });   // Esc
  $('keyGuideLink').addEventListener('click', (e) => { e.preventDefault(); openKeyGuide(); });
  function closeAllDialogs() { document.querySelectorAll('dialog[open]').forEach(d => d.close()); }

  /* ---------- Desk objects: typewriter = main page, letter = past letters, book = info ---------- */
  $('peekTypewriter').addEventListener('click', () => {
    closeAllDialogs(); closeMenu(); closePage();
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    draft.focus({ preventScroll: true });
  });
  // Already on that page? Just go back to its top.
  const toPageTop = () => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  $('peekBook').addEventListener('click', () => { if (pageOpen === 'info') toPageTop(); else openInfo(); });
  $('peekLetter').addEventListener('click', () => { if (pageOpen === 'letters') toPageTop(); else openHistory(); });


  /* ---------- First run ---------- */
  route();   // a link straight to #letters or #info opens that page
  if (!pageOpen) draft.focus();   // no key needed to start: letters use the shared key until you add your own
})();
