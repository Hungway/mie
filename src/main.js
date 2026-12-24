import { Experience } from './experience.js';
import { THEMES, THEME_ORDER, QUALITY } from './themes.js';
import { Sound, TRACKS } from './audio.js';

const DEFAULT_CARD = {
  title: '新春快乐',
  showTitle: true,
  showPoem: true,
  showBrand: true,
  to: '亲爱的朱女士：',
  lines: [
    '这一树灯火，一盏一盏为你点亮。',
    '愿我们都找到想要的自由，',
    '做两阵并肩的风，',
    '吹过山海，吹向没看过的雪山与星河。',
  ],
  showLetter: true,
};

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const body = document.body;

// Saved choices. Storage can be blocked (private windows, strict settings); the page then just forgets.
const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      /* storage blocked */
    }
  },
};

// ---------- card text: defaults, then saved edits, then link parameters ----------
const clean = (s, max) => [...String(s ?? '')].slice(0, max).join('');
function loadCard() {
  let card = { ...DEFAULT_CARD, lines: [...DEFAULT_CARD.lines] };
  try {
    const saved = JSON.parse(store.get('glt.card') || 'null');
    if (saved && typeof saved === 'object') card = { ...card, ...saved };
  } catch {
    /* ignore broken storage */
  }
  if (params.has('title')) card.title = params.get('title');
  if (params.has('notitle')) card.showTitle = false;
  if (params.has('nopoem')) card.showPoem = false;
  if (params.has('nobrand')) card.showBrand = false;
  if (params.has('to')) card.to = params.get('to');
  if (params.has('msg')) card.lines = params.get('msg').split('|');
  if (params.has('noletter')) card.showLetter = false;
  card.title = clean(card.title, 14);
  card.to = clean(card.to, 20);
  card.lines = (Array.isArray(card.lines) ? card.lines : []).slice(0, 10).map((l) => clean(l, 24));
  return card;
}
let card = loadCard();
const saveCard = () => store.set('glt.card', JSON.stringify(card));

// Page texts that can be hidden: card flag, the body class that hides it, its toggle in the panel.
const PARTS = [
  ['showTitle', 'no-title', 'tg-title'],
  ['showPoem', 'no-poem', 'tg-poem'],
  ['showBrand', 'no-brand', 'tg-brand'],
  ['showLetter', 'no-letter', 'tg-letter'],
];
const applyParts = () => PARTS.forEach(([key, cls]) => body.classList.toggle(cls, !card[key]));

function applyTitle() {
  const text = card.title.trim() || DEFAULT_CARD.title;
  const el = $('greeting');
  el.textContent = text;
  el.dataset.text = text;
  const n = [...text].length;
  document.documentElement.style.setProperty('--title-k', n <= 4 ? '1' : Math.max(0.5, 4.4 / (n + 0.4)).toFixed(3));
}
applyTitle();
applyParts();

// ---------- scene and sound: the tree starts growing at load ----------
const qualityId = (id) => (QUALITY[id]?.id === id ? id : null);
const exp = new Experience($('scene'), {
  gate: false,
  theme: store.get('glt.theme'),
  quality: qualityId(store.get('glt.quality')) ?? undefined,
});

// The first piece: ?track=1..n in the link, else the one picked last time
// (music-ui.js keeps that in 'glt.track' as a 0-based index).
function firstTrack() {
  const n = TRACKS.length;
  const fromLink = Number(params.get('track'));
  if (Number.isInteger(fromLink) && fromLink >= 1 && fromLink <= n) return fromLink - 1;
  const saved = Number(store.get('glt.track'));
  return Number.isInteger(saved) && saved >= 0 && saved < n ? saved : 0;
}
const sound = new Sound('./audio/', { track: firstTrack() });
window.__exp = exp;
window.__sound = sound;
// Particle horse and goat for the fireworks show: a module of its own; the page works without it.
import('./animals.js').then(({ Animals }) => { exp.animals = new Animals(exp); }).catch(() => {});

// ---------- music: plays by itself where the browser allows it, otherwise from the first touch or key ----------
const HINT = matchMedia('(pointer: coarse)').matches ? '单指旋转 · 双指缩放 · 轻点夜空放烟花' : '拖动旋转 · 滚轮缩放 · 轻点夜空放烟花';
const GESTURES = ['pointerdown', 'touchend', 'click', 'keydown'];
const GESTURE_OPTS = { capture: true, passive: true };
const unlock = () => sound.unlock();
let musicStarted = false;
function musicPending(on) {
  body.classList.toggle('music-pending', on);
  $('hint').textContent = (on ? '轻触开启音乐 · ' : '') + HINT;
}
function startMusicOnce() {
  if (musicStarted) return;
  musicStarted = true;
  // the tree has been growing since load: join the music at the same point of the intro
  sound.startMusic(performance.now() - exp.introTime * 1000);
  musicPending(false);
  GESTURES.forEach((type) => window.removeEventListener(type, unlock, GESTURE_OPTS));
}
musicPending(true);
sound.onrunning = startMusicOnce;
GESTURES.forEach((type) => window.addEventListener(type, unlock, GESTURE_OPTS));
sound.unlock();
if (sound.running) startMusicOnce();

// ---------- letter typing ----------
let typingToken = 0;
function resetLetter() {
  typingToken++;
  $('letter-to').textContent = '';
  $('letter-lines').replaceChildren();
}
async function typeLetter(instant = false) {
  const token = ++typingToken;
  const to = $('letter-to');
  const box = $('letter-lines');
  to.textContent = '';
  box.replaceChildren();
  const lines = card.lines.filter((l) => l.trim() !== '');
  const rows = [to, ...lines.map(() => box.appendChild(document.createElement('div')))];
  const texts = [card.to, ...lines];
  for (let r = 0; r < rows.length; r++) {
    rows[r].classList.add('caret');
    for (const ch of texts[r]) {
      if (token !== typingToken) return;
      rows[r].textContent += ch;
      if (!instant) await new Promise((res) => setTimeout(res, /[，。、！？；：—]/.test(ch) ? 300 : 115));
    }
    if (!instant) await new Promise((res) => setTimeout(res, 360));
    if (r < rows.length - 1 || instant) rows[r].classList.remove('caret');
  }
}

exp.on('reveal', () => body.classList.add('revealed'));
exp.on('introdone', () => {
  typeLetter(exp.frozen);
  exp.fireworks?.setAmbient(true);
});
exp.on('introstart', () => {
  body.classList.remove('revealed', 'hint-off');
  resetLetter();
});
exp.on('tap', () => body.classList.add('hint-off'));

// ---------- fireworks: sound for every rocket and burst, and the 三·二·一 show ----------
const rnd = (a, b) => a + Math.random() * (b - a);
const level = (d) => Math.min(1, Math.max(0.14, Math.pow(20 / Math.max(d, 1), 1.15)));
const BIG_SHELLS = /willow|brocade|palm|chrysanthemum|text/;
// Event delays are seconds from now; sound reaches us a little after the light.
const when = (e, d = 0) => Math.max(0, (e.delay || 0) + Math.min(d / 240, 0.5));
const SHOW_FX = 1.35;
let showing = false;
// Far-off background shells stay soft under the music; tapped shells and the show get more punch.
const mix = (e) => (e.ambient ? 0.45 : showing ? SHOW_FX : 1.2);
function wireFireworkSound(fw) {
  fw.on('launch', (e) => {
    // a shell someone tapped: the music steps back while it flies and bursts
    if (!e.ambient && !showing) sound.duckForShell(4);
    const d = exp.distanceTo(e.position);
    sound.play('firework-lift', { delay: when(e), gain: 0.7 * level(d) * mix(e), rate: rnd(0.96, 1.04), pan: 0.7 * exp.panFor(e.position) });
  });
  fw.on('burst', (e) => {
    const d = e.distance ?? exp.distanceTo(e.position);
    const big = BIG_SHELLS.test(e.type || '') || (e.scale ?? 1) >= 0.9;
    sound.play(big ? 'firework-burst-big' : 'firework-burst-small', {
      delay: when(e, d),
      gain: level(d) * rnd(0.8, 1) * mix(e),
      rate: rnd(0.95, 1.05),
      pan: 0.7 * exp.panFor(e.position),
    });
  });
  fw.on('crackle', (e) => {
    const d = e.distance ?? exp.distanceTo(e.position);
    sound.play('firework-crackle', { delay: when(e, d), gain: 0.8 * level(d) * mix(e), rate: rnd(0.95, 1.05), pan: 0.7 * exp.panFor(e.position) });
  });
}
exp.on('fireworksready', (fw) => {
  wireFireworkSound(fw);
  if (exp._introDone) fw.setAmbient(true);
  if (params.has('show')) setTimeout(fireworkShow, 300);
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function fireworkShow() {
  const fw = exp.fireworks;
  if (!fw || showing) return;
  showing = true;
  openOnly(null);
  // the music makes room for the show from the first count
  sound.duckForShow(true);
  const btn = $('btn-fireworks');
  btn.classList.add('busy');
  // Page text steps aside while the sky has the stage.
  body.classList.add('fw-show', 'counting');
  const box = $('countdown');
  const ticks = ['三', '二', '一'];
  for (let i = 0; i < ticks.length; i++) {
    const el = document.createElement('span');
    el.textContent = ticks[i];
    el.dataset.text = ticks[i];
    box.replaceChildren(el);
    sound.play('ui-chime', { gain: 0.8, rate: [1, 1.12, 1.26][i] });
    await sleep(1000);
  }
  box.replaceChildren();
  body.classList.remove('counting');
  sound.play('firecracker-string', { gain: 0.45 * SHOW_FX, pan: -0.3, delay: 0.2 });
  // The sky spells the page title; long titles fall back to the default greeting.
  const title = card.title.trim();
  const text = title && [...title].length <= 6 ? title : DEFAULT_CARD.title;
  const duration = fw.playShow({ text });
  exp.animals?.playShow?.();
  // Follow the show's own clock, which stops with the tab; the visible-time cap is only a safety net.
  await sleep(4000);
  let waited = 4;
  while (fw.showPlaying && waited < duration + 15) {
    await sleep(250);
    if (!document.hidden) waited += 0.25;
  }
  body.classList.remove('fw-show');
  btn.classList.remove('busy');
  sound.duckForShow(false);
  showing = false;
}
$('btn-fireworks').addEventListener('click', () => {
  sound.unlock();
  fireworkShow();
});

// ---------- settings panel and music popover: at most one is open ----------
const panel = $('panel');
const btnSettings = $('btn-settings');
const btnMusic = $('btn-music');
const topRight = document.querySelector('.top-right');
let music = null; // the music popover, once music-ui.js has loaded

const panelOpen = () => !panel.classList.contains('hidden');
const musicOpen = () => !!music?.isOpen;

// Reflect what is open: the settings button, the faded letter, the live 画质 readout.
// (music-ui.js keeps the music button's own state.)
function syncOpen() {
  const p = panelOpen();
  btnSettings.setAttribute('aria-expanded', String(p));
  body.classList.toggle('panel-open', p || musicOpen());
  watchStats(p);
}
// Open the panel, the music popover, or neither (null).
function openOnly(which) {
  panel.classList.toggle('hidden', which !== 'panel');
  if (which === 'music') music?.open();
  else if (musicOpen()) music.close();
  syncOpen();
}
btnSettings.addEventListener('click', () => openOnly(panelOpen() ? null : 'panel'));
btnMusic.addEventListener('click', () => openOnly(musicOpen() ? null : 'music'));

// While one is open, a tap anywhere else only closes it: no firework, no tree pulse, no turn.
window.addEventListener(
  'pointerdown',
  (e) => {
    if (!panelOpen() && !musicOpen()) return;
    const t = e.target;
    if (panel.contains(t) || topRight.contains(t) || music?.el?.contains(t)) return;
    openOnly(null);
    // the scene listens on the canvas, so stopping the press here is enough
    if (t === exp.canvas) e.stopPropagation();
  },
  { capture: true }
);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (panelOpen() || musicOpen())) openOnly(null);
});

// Loaded on its own, like the fireworks: the tree never waits for (or breaks because of) the popover.
import('./music-ui.js')
  .then(({ initMusicUI }) => {
    music = initMusicUI({ sound, button: btnMusic });
    if (params.has('music')) openOnly('music');
  })
  .catch((err) => console.warn('music popover unavailable:', err.message));

// 配色
const themesBox = $('themes');
function markTheme() {
  const t = THEMES[exp.themeId];
  for (const s of themesBox.children) s.classList.toggle('active', s.dataset.theme === exp.themeId);
  $('theme-name').textContent = t.name;
  document.documentElement.style.setProperty('--ui', t.ui);
}
for (const id of THEME_ORDER) {
  const t = THEMES[id];
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'swatch';
  b.dataset.theme = id;
  b.style.background = t.swatch;
  b.title = t.name;
  b.setAttribute('aria-label', t.name);
  b.addEventListener('click', () => {
    exp.setTheme(id);
    store.set('glt.theme', id);
    markTheme();
  });
  themesBox.appendChild(b);
}
markTheme();

// 画质: 自动 lets the scene decide; the readout under the chips shows what it is drawing.
const qualityBox = $('quality');
const readout = $('quality-info');
for (const q of [{ id: 'auto', label: '自动' }, ...Object.values(QUALITY)]) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.dataset.q = q.id;
  b.textContent = q.label;
  b.addEventListener('click', () => chooseQuality(q.id));
  qualityBox.appendChild(b);
}
const drawnQuality = () => exp.stats?.().quality ?? exp.quality?.id;
function markQuality() {
  const chosen = qualityId(store.get('glt.quality')) ?? 'auto';
  const drawn = drawnQuality();
  for (const b of qualityBox.children) {
    const on = b.dataset.q === chosen;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('current', chosen === 'auto' && b.dataset.q === drawn);
  }
}
function chooseQuality(id) {
  store.set('glt.quality', id === 'auto' ? null : id);
  // a scene that can't switch live picks the saved choice up when the page loads again
  if (!exp.setQuality) {
    location.reload();
    return;
  }
  exp.setQuality(id);
  markQuality();
  showStats();
}
let note = null; // { text, until }: a short message shown in place of the readout
function showStats() {
  const now = performance.now();
  if (note) {
    note.until ||= now + 4000;
    if (now < note.until) {
      readout.textContent = note.text;
      readout.classList.add('note');
      return;
    }
    note = null;
  }
  readout.classList.remove('note');
  const s = exp.stats?.() ?? { particles: exp.particleCount };
  const bits = [];
  if (s.particles) bits.push(`约 ${(s.particles / 1e4).toFixed(1)} 万光点`);
  if (s.fps) bits.push(`${Math.round(s.fps)} 帧`);
  readout.textContent = bits.join(' · ');
}
let statsTimer = 0;
function watchStats(on) {
  if (on === Boolean(statsTimer)) return;
  clearInterval(statsTimer);
  statsTimer = on ? setInterval(showStats, 1000) : 0;
  if (on) {
    markQuality();
    showStats();
  }
}
exp.on('qualitychange', ({ id, auto } = {}) => {
  markQuality();
  if (!auto || !QUALITY[id]) return;
  // seen now if the panel is open, else the next time it opens
  note = { text: `已自动调到 ${QUALITY[id].label}`, until: 0 };
  if (panelOpen()) showStats();
});

$('btn-scatter').addEventListener('click', (e) => {
  const on = !e.currentTarget.classList.contains('active');
  e.currentTarget.classList.toggle('active', on);
  e.currentTarget.textContent = on ? '聚成灯树' : '星河散开';
  exp.setScatter(on);
});
$('btn-replay').addEventListener('click', () => {
  exp.replayIntro();
  if (sound.running) sound.startMusic(performance.now(), { fromStart: true });
});
$('btn-full').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.();
});

// title and letter text, and which page texts show
const inTitle = $('in-title');
const inTo = $('in-to');
const inLetter = $('in-letter');
function fillFields() {
  inTitle.value = card.title;
  inTo.value = card.to;
  inLetter.value = card.lines.join('\n');
  for (const [key, , id] of PARTS) {
    $(id).setAttribute('aria-pressed', String(card[key]));
    $(id).textContent = card[key] ? '显示' : '隐藏';
  }
}
fillFields();
inTitle.addEventListener('input', () => {
  card.title = clean(inTitle.value, 14);
  applyTitle();
  saveCard();
});
for (const [key, , id] of PARTS) {
  $(id).addEventListener('click', () => {
    card[key] = !card[key];
    applyParts();
    fillFields();
    saveCard();
  });
}
const letterChanged = () => {
  card.to = clean(inTo.value, 20);
  card.lines = inLetter.value.split('\n').slice(0, 10).map((l) => clean(l, 24));
  saveCard();
  if (exp._introDone) typeLetter(true);
};
inTo.addEventListener('input', letterChanged);
inLetter.addEventListener('input', letterChanged);
$('btn-retype').addEventListener('click', () => typeLetter(false));
$('btn-reset-text').addEventListener('click', () => {
  card = { ...DEFAULT_CARD, lines: [...DEFAULT_CARD.lines] };
  store.set('glt.card', null);
  applyTitle();
  applyParts();
  fillFields();
  typeLetter(true);
});
// typing in the fields must not reach the scene's keyboard handling
for (const el of [inTitle, inTo, inLetter]) el.addEventListener('keydown', (e) => e.stopPropagation());

setTimeout(() => body.classList.add('hint-off'), 20000);

if (exp.params.has('scatter')) {
  exp.scatter = exp.scatterTarget = 1;
}
if (params.has('panel')) openOnly('panel');
