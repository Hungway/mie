import { Experience } from './experience.js';
import { THEMES, THEME_ORDER } from './themes.js';
import { Sound, TRACKS } from './audio.js';
import { panelFonts, starFonts, fontReady, registerWorker, slowLine } from './load.js';

// start-up milestones for the watch in index.html (the fallback line and the ?diag readout)
const mark = (name) => window.__gltDiag?.mark(name);
mark('module');

const DEFAULT_CARD = {
  title: '新春快乐',
  showTitle: true,
  showPoem: true,
  showBrand: true,
  to: '亲爱的朱女士：',
  lines: [
    '这一树灯火，一盏一盏为你点亮。',
    '愿我们终会找到自由，',
    '做两阵并肩的风，吹过山海，',
    '吹向没看过的雪山与星河',
  ],
  showLetter: true,
};

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const body = document.body;
// Classic (always shown) scrollbars take room; with them the panels keep a fixed 6px gutter (style.css).
{
  const probe = document.createElement('div');
  probe.className = 'sb-probe';
  probe.style.cssText = 'position:absolute;top:-99px;width:50px;height:50px;overflow:scroll;visibility:hidden';
  body.appendChild(probe);
  if (probe.offsetWidth - probe.clientWidth > 0) document.documentElement.classList.add('classic-scrollbars');
  probe.remove();
}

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
const OLD_LINES = '这一树灯火，一盏一盏为你点亮。|愿我们都找到想要的自由，|做两阵并肩的风，|吹过山海，吹向没看过的雪山与星河。';
function loadCard() {
  let card = { ...DEFAULT_CARD, lines: [...DEFAULT_CARD.lines] };
  try {
    const saved = JSON.parse(store.get('glt.card') || 'null');
    if (saved && typeof saved === 'object') {
      // a card saved before round 7 still carries the old default letter: let the new default show
      if (Array.isArray(saved.lines) && saved.lines.join('|') === OLD_LINES) delete saved.lines;
      card = { ...card, ...saved };
    }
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
// (小标题 is not on the page on an upright phone, and has no switch there, so it does not count)
const allHidden = () => PARTS.every(([key, , id]) => !card[key] || getComputedStyle($(id)).display === 'none');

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
// fonts beyond the intro's own glyphs: start them now that the scripts are in (load.js)
if (!slowLine()) panelFonts();
fontReady('400 16px "LXGW WenKai"', card.to + card.lines.join(''));

// ---------- scene and sound: the tree starts growing at load ----------
// (the picture quality is always automatic; a level chosen in the settings of old is forgotten)
store.set('glt.quality', null);
// On a slow line the first 10 s of music (~80 KB) go before everything else that is still to come, and the
// rest comes one by one, each once the music has enough in hand; else everything at once.
let musicHere = () => {};
let queue = slowLine() ? new Promise((go) => (musicHere = go)) : null;
const inTurn = (load) => {
  if (!queue) return load();
  const done = queue.then(() => sound.spare(8000)).then(load);
  queue = done.catch(() => {});
  return done;
};
let fireworksTurn;
const exp = new Experience($('scene'), {
  gate: false,
  later: new Promise((go) => (fireworksTurn = go)), // when the fireworks may load
  theme: store.get('glt.theme'),
});
exp.on('introstart', () => mark('intro'));
exp.on('reveal', () => mark('title'));
exp.on('introdone', () => mark('introdone'));

// The first piece: ?track=1..n in the link, else the one picked last time
// (music-ui.js keeps that in 'glt.track' as a 0-based index).
function firstTrack() {
  const n = TRACKS.length;
  const fromLink = Number(params.get('track'));
  if (Number.isInteger(fromLink) && fromLink >= 1 && fromLink <= n) return fromLink - 1;
  const saved = Number(store.get('glt.track'));
  return Number.isInteger(saved) && saved >= 0 && saved < n ? saved : 0;
}
// Nothing downloads before the first frame: the page's own files come first (a tap loads at once).
const sound = new Sound('./audio/', { track: firstTrack(), defer: true, slow: slowLine });
exp.on('firstframe', () => sound.load());
setTimeout(() => sound.load(), 6000); // in case the scene never draws
window.__exp = exp;
window.__sound = sound;
sound.first(7000, 2).then(musicHere);

// ---------- music: plays by itself where the browser allows it, otherwise from the first touch or key ----------
const HINT = matchMedia('(pointer: coarse)').matches ? '单指旋转 · 双指缩放 · 轻点夜空放烟花' : '拖动旋转 · 滚轮缩放 · 轻点夜空放烟花';
const GESTURES = ['pointerdown', 'touchend', 'click', 'keydown'];
const GESTURE_OPTS = { capture: true, passive: true };
const unlock = () => sound.unlock();
let musicStarted = false;
// While the sound waits for a first touch, 点击屏幕开启声音 stands in the hint's place (style.css).
function musicPending(on) {
  body.classList.toggle('music-pending', on);
  $('hint').textContent = HINT;
  hintClock();
}
// The gesture hint shows once per visit and for 10 s at most, fading in and out included (owner),
// whether or not anything is touched; 重新生长 does not bring it back. The clock starts when it comes
// into view: the scene revealed and the sound on.
const HINT_MS = 10000 - 1200; // less the fade out (style.css .hint)
let hintTimer = 0;
function hintClock() {
  if (hintTimer || !body.classList.contains('revealed') || body.classList.contains('music-pending')) return;
  hintTimer = setTimeout(() => body.classList.add('hint-off'), HINT_MS);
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
// the other pieces download in the background once the intro is over (audio.js preloadRest)
exp.on('introdone', () => sound.preloadRest());
// A slow line: what can wait (the other fonts, the copy for the next visit) waits until the music is in
// and the fireworks are here; 60 s at most where the music was never turned on.
const lineFree = slowLine()
  ? Promise.race([
      Promise.all([sound.lineFree(), new Promise((go) => exp.on('fireworksready', go))]),
      new Promise((go) => setTimeout(() => !musicStarted && go(), 60000)),
    ])
  : Promise.resolve();
// The tap that turns the sound on does only that (owner): no firework, no pulse of the tree, and the
// gesture hint stays, as it only shows after it. Only the first one: should the sound stay blocked,
// later taps are ordinary ones. (Listens before unlock does, which may start the music at once.)
let pressWhilePending = false;
let soundTaps = 0;
window.addEventListener('pointerdown', () => {
  pressWhilePending = body.classList.contains('music-pending');
  if (pressWhilePending) soundTaps++;
}, { capture: true, passive: true });
exp.tapAllowed = () => !(pressWhilePending && soundTaps === 1);
GESTURES.forEach((type) => window.addEventListener(type, unlock, GESTURE_OPTS));
sound.unlock(false);
if (sound.running) startMusicOnce();
// 微信: a callback from its JS bridge may start sound the way a tap does, so the first touch is not
// needed there. Same entry as a tap; if the context still waits, the hint stays and a tap finishes it.
const weixin = /MicroMessenger/i.test(navigator.userAgent || '');
if (weixin) {
  const viaWeixin = () => {
    try {
      window.WeixinJSBridge.invoke('getNetworkType', {}, () => {
        if (!musicStarted) unlock();
      });
    } catch {
      /* no bridge after all: the tap still works */
    }
  };
  // Reading the bridge can throw in a webview that keeps it behind a guarded getter: the sound
  // then waits for a tap as it does everywhere else.
  let hasBridge = false;
  try {
    hasBridge = !!window.WeixinJSBridge?.invoke;
  } catch {
    hasBridge = false;
  }
  if (hasBridge) viaWeixin();
  else document.addEventListener('WeixinJSBridgeReady', viaWeixin, { once: true });
}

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
    // letter lines are typed into one span per clause: a long line that does not fit wraps after a
    // comma, never in the middle of a clause (style.css .letter-lines span)
    let seg = null;
    for (const ch of texts[r]) {
      if (token !== typingToken) return;
      if (r === 0) rows[r].textContent += ch;
      else {
        if (!seg) seg = rows[r].appendChild(document.createElement('span'));
        seg.textContent += ch;
        if (/[，、；：]/.test(ch)) seg = null;
      }
      if (!instant) await new Promise((res) => setTimeout(res, /[，。、！？；：—]/.test(ch) ? 300 : 115));
    }
    if (!instant) await new Promise((res) => setTimeout(res, 360));
    if (r < rows.length - 1 || instant) rows[r].classList.remove('caret');
  }
}

// the title is written out once its font is in (never in a stand-in font first), 5 s at most
let revealSeq = 0;
exp.on('reveal', () => {
  const k = revealSeq;
  fontReady('600 40px "Noto Serif SC"', $('greeting').textContent).then(() => {
    if (k !== revealSeq) return;
    body.classList.add('revealed');
    hintClock();
  });
});
registerWorker(Promise.all([new Promise((go) => exp.on('introdone', go)), lineFree])); // service worker for the next visit, after the intro (load.js)
exp.on('introdone', () => {
  typeLetter(exp.frozen);
  exp.fireworks?.setAmbient(true);
});
exp.on('introstart', () => {
  revealSeq++;
  if (hintTimer) body.classList.add('hint-off'); // seen already
  body.classList.remove('revealed');
  resetLetter();
});
// (the tap that turned the sound on is no tap here, see tapAllowed; the hint only shows after it)
exp.on('tap', () => {
  body.classList.add('hint-off');
});

// ---------- fireworks: sound for every burst and fall, and the 三·二·一 show ----------
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const level = (d) => Math.min(1, Math.max(0.14, Math.pow(20 / Math.max(d, 1), 1.15)));
const BIG_SHELLS = /willow|brocade|palm|chrysanthemum|text|horsetail|jelly/;
// Event delays are seconds from now; sound reaches us a little after the light.
const when = (e, d = 0) => Math.max(0, (e.delay || 0) + Math.min(d / 240, 0.5));
// far shells sound duller as well as softer (air takes the top off)
const muffle = (d) => (d > 30 ? Math.max(1400, 9000 * Math.pow(30 / d, 2.5)) : 0);
const SHOW_FX = 1.35;
// 升空「咻」: off (0). To bring it back, quieter than before, set e.g. 0.3 (the old level was 1).
const LIFT_GAIN = 0;
let showing = false;
// Far-off background shells stay soft under the music; tapped shells and the show get more punch.
const mix = (e) => (e.ambient ? 0.45 : showing ? SHOW_FX : 1.2);
// What each kind of shell does after its main report (gain, start after the burst, length in s;
// `life` is the shell's own lifetime from fireworks.js). Everything gets a fresh rate, start point
// and level each time, so two shells of a kind never sound quite the same.
//   柳 锦冠 马尾: a long soft sizzle as the glitter falls; 棕榈 a shorter one
//   闪烁: fine crisp blinks; 牡丹 菊 环 土星 拼字: the report and a faint afterglow only
//   龙蛋 千轮 子母 十字: their crackle / string of small reports comes with the 'crackle' event
const FALL = {
  willow: { g: 0.95, at: 0.35, len: (l) => Math.min(l - 0.4, 4.6) },
  brocade: { g: 0.85, at: 0.3, len: (l) => Math.min(l - 0.4, 4.2) },
  horsetail: { g: 0.9, at: 0.55, len: (l) => Math.min(l - 0.5, 4.4) },
  jellyfish: { g: 0.72, at: 0.6, len: (l) => Math.min(l - 0.8, 4.6) }, // 水母: the tentacles' soft fall
  moonjelly: { g: 0.55, at: 0.6, len: (l) => Math.min(l - 0.8, 3.4) },
  jellyswarm: { g: 0.72, at: 0.6, len: (l) => Math.min(l - 0.8, 4.6) },
  palm: { g: 0.6, at: 0.3, len: (l) => Math.min(l * 0.7, 3.0) },
  chrysanthemum: { g: 0.32, at: 0.3, len: () => 2.2 },
  peony: { g: 0.18, at: 0.25, len: () => 1.5 },
  ring: { g: 0.18, at: 0.25, len: () => 1.5 },
  saturn: { g: 0.2, at: 0.25, len: () => 1.6 },
};
// The show fires about three times as many shells as it used to (fireworks.js SHOW_FILL), so the
// sound is rationed. Reservations cover the scheduled playback interval in seconds.
//  - regular reports fade out within BOOM_LENGTH (fill: FILL_LENGTH) and use up to three voices;
//    the fourth is reserved for the countdown and greeting. The three belong to the main shells:
//    a fill report is only heard while fewer than FILL_ROOM reports sound at all, so it can never
//    take the voice a main shell (the jellyfish, the willow, the finale) is about to claim. Fill
//    reports less than BOOM_CLOSE s from another report are left out too, so a salvo is heard as one.
//  - every show report is a little softer than before (SHOW_BOOM), fill shells softer still
//    (FILL_BOOM; most of them are far off, so their distance takes off more)
//  - falls, sizzles and crackles: over TAIL_VOICES, omit fill tails and turn down the main ones
//  - 新春快乐 (and the burst of the countdown's 一): its report and the firecracker string keep their level; other reports within
//    TEXT_CLEAR s of it are halved (fill ones left out), so the greeting stands out
const BOOM_VOICES = 4;
const BOOM_LENGTH = 1.25;
const FILL_LENGTH = 0.9;
const FILL_ROOM = 2; // reports sounding (main and fill) under which a fill report is heard
const BOOM_CLOSE = 0.12;
const SHOW_BOOM = 0.85;
const FILL_BOOM = 0.55;
const TAIL_VOICES = 5;
const FILL_TAIL = 0.5;
const TEXT_CLEAR = 0.7;
const voices = { boom: [], tail: [] }; // [start, end(, minor)] of what is sounding or scheduled
const clock = () => performance.now() / 1000;
// `minor` (0 main, 1 fill): count only that kind; omitted: count all
function sounding(list, at, len, now = clock(), minor) {
  for (let i = list.length - 1; i >= 0; i--) if (list[i][1] < now) list.splice(i, 1);
  let n = 0;
  for (const [a, b, m] of list) if ((minor === undefined || m === minor) && a < at + len && b > at) n++;
  return n;
}
// Room for a fall / sizzle / crackle of `len` s from `t` s on: the gain factor, 0 to leave it out.
function tailRoom(e, t, len) {
  if (!showing || e.ambient) return 1;
  const at = clock() + t;
  const n = sounding(voices.tail, at, Math.min(len, 1.5));
  if (n >= TAIL_VOICES && e.minor) return 0;
  const k = e.minor ? FILL_TAIL : n >= TAIL_VOICES ? 0.7 : 1;
  voices.tail.push([at, at + len]);
  return k;
}
let lastBoom = '';
// The show's gain for a report at `t` s from now: 0 to leave it out (see BOOM_VOICES).
function boomRoom(e, t, len) {
  const now = sound.ctx?.currentTime ?? clock();
  const at = now + t;
  const tIn = exp.fireworks?.showTextIn;
  const nearText = tIn != null && Math.abs(tIn - t) < TEXT_CLEAR;
  if (e.minor) {
    if (nearText || sounding(voices.boom, at, len, now) >= FILL_ROOM) return 0;
    if (voices.boom.some(([a]) => Math.abs(a - at) < BOOM_CLOSE)) return 0;
    voices.boom.push([at, at + len, 1]);
    return FILL_BOOM;
  }
  if (sounding(voices.boom, at, len, now, 0) >= BOOM_VOICES - 1) return 0;
  voices.boom.push([at, at + len, 0]);
  return SHOW_BOOM * (nearText ? 0.5 : 1);
}
function boom(e, d, big) {
  const delay = when(e, d);
  const limited = showing && e.type !== 'text' && e.type !== 'countdown';
  const duration = limited ? (e.minor ? FILL_LENGTH : BOOM_LENGTH) : 0;
  const rate = big ? rnd(0.9, 1.06) : rnd(0.92, 1.1);
  // Buffer sources play for another 10 ms after their fade; include that in the reservation.
  const room = limited ? boomRoom(e, delay, (duration + 0.01) / rate) : 1;
  if (room <= 0) return;
  // two takes of each size, alternated at random, never the same take twice in a row
  const takes = big ? ['firework-burst-big', 'firework-burst-big-2'] : ['firework-burst-small', 'firework-burst-small-2'];
  let name = pick(takes);
  if (name === lastBoom && Math.random() < 0.7) name = takes[1 - takes.indexOf(name)];
  lastBoom = name;
  // small-charge shells (strobe, senrin) report a little lighter
  const soft = /strobe|senrin/.test(e.type || '') ? 0.8 : 1;
  sound.play(name, {
    delay,
    gain: level(d) * rnd(0.8, 1) * mix(e) * soft * room,
    rate,
    duration,
    pan: 0.7 * exp.panFor(e.position),
    lp: muffle(d),
  });
}
function wireFireworkSound(fw) {
  if (LIFT_GAIN > 0) sound.want('firework-lift');
  fw.on('launch', (e) => {
    // a shell someone tapped: the music steps back while it flies and bursts
    if (!e.ambient && !showing) sound.duckForShell(4);
    if (LIFT_GAIN <= 0) return;
    const d = exp.distanceTo(e.position);
    sound.play('firework-lift', { delay: when(e), gain: 0.7 * LIFT_GAIN * level(d) * mix(e), rate: rnd(0.96, 1.04), pan: 0.7 * exp.panFor(e.position) });
  });
  fw.on('burst', (e) => {
    const d = e.distance ?? exp.distanceTo(e.position);
    const type = e.type || '';
    const big = BIG_SHELLS.test(type) || (e.scale ?? 1) >= 0.9;
    boom(e, d, big);
    const t = when(e, d);
    const pan = 0.7 * exp.panFor(e.position);
    const lp = muffle(d);
    const life = e.life || 2.5;
    const f = FALL[type];
    // afterglows are only for shells near enough to hear them; falls carry further
    const fk = f && (f.g > 0.3 || !e.ambient) && (!e.minor || f.g > 0.5) ? tailRoom(e, t + f.at, Math.max(0.8, f.len(life))) : 0;
    if (fk > 0) {
      const len = Math.max(0.8, f.len(life));
      sound.play('firework-fall', {
        delay: t + f.at * rnd(0.85, 1.15),
        gain: f.g * level(d) * mix(e) * rnd(0.8, 1.05) * fk,
        rate: rnd(0.9, 1.1),
        offset: rnd(0, 0.3),
        duration: len,
        fade: Math.min(1.4, len * 0.45),
        pan: pan * rnd(0.7, 1.2),
        lp,
      });
    }
    const sk = type === 'strobe' ? tailRoom(e, t + 0.4, Math.max(1.2, Math.min(life - 0.4, 2.9))) : 0;
    if (sk > 0) {
      const len = Math.max(1.2, Math.min(life - 0.4, 2.9));
      sound.play('firework-strobe', {
        delay: t + rnd(0.38, 0.5),
        gain: 0.95 * level(d) * mix(e) * rnd(0.85, 1.05) * sk,
        rate: rnd(0.9, 1.1),
        offset: rnd(0, 0.25),
        duration: len,
        fade: 0.6,
        pan,
        lp,
      });
    }
    if (type === 'text') {
      // the glyphs drift down as glitter once they have stood; firecrackers greet 新春快乐 (show only)
      const fallAt = e.fallAt ?? 3.3;
      sound.play('firework-fall', { delay: t + fallAt + 0.2, gain: 0.55 * mix(e) * level(d), rate: rnd(0.95, 1.05), offset: 0.1, duration: 2.6, fade: 1.2, pan });
      if (showing) sound.play('firecracker-string', { delay: t + 0.35, gain: 0.3 * SHOW_FX, pan: -0.35 });
    }
  });
  fw.on('crackle', (e) => {
    const d = e.distance ?? exp.distanceTo(e.position);
    const o = { delay: when(e, d), pan: 0.7 * exp.panFor(e.position), lp: muffle(d) };
    const room = tailRoom(e, o.delay, 1.2);
    if (room <= 0) return;
    const k = level(d) * mix(e) * room;
    switch (e.type) {
      case 'crackle': // 龙蛋: the whole cloud crackles
        sound.play('firework-dragon', { ...o, gain: 1.0 * k * rnd(0.85, 1.05), rate: rnd(0.9, 1.1), offset: rnd(0, 0.05) });
        break;
      case 'senrin': // 千轮: one small report per little flower, one after another
        sound.play('firework-pops', { ...o, gain: 0.95 * k * rnd(0.85, 1.05), rate: rnd(0.88, 1.12) });
        break;
      case 'multibreak': // 子母: every star blooms again, nearly at once: a tight run of small reports
        sound.play('firework-pops', { ...o, gain: 0.8 * k * rnd(0.85, 1.05), rate: rnd(1.45, 1.75) });
        break;
      case 'crossette': // 十字: every star splits with a crack
        sound.play('firework-split', { ...o, gain: 0.95 * k * rnd(0.85, 1.05), rate: rnd(0.9, 1.12) });
        break;
      default: // stars that crackle as they burn out (菊+crackle, 柳+crackle ...)
        sound.play('firework-crackle', { ...o, gain: 0.8 * k * rnd(0.85, 1.05), rate: rnd(0.92, 1.08) });
    }
  });
}

// ---------- the pegasus' hooves ----------
// pegasus-hoof holds HOOF_N strikes HOOF_STEP s apart (music/engine/sfx.mjs); one is played per
// footfall. animals.js reports footfalls with onHoof(cb), cb({ leg, position, strength }); without
// it the gallop is guessed: four beats (hinds, then fores) and a moment in the air, ~2.25 strides/s,
// while the horse is on stage (0.5 to 3.5 s into the show, left to right).
const HOOF_N = 5;
const HOOF_STEP = 0.5;
const HOOF_GAIN = 0.32;
let lastHoof = -1;
function hoof({ position, strength = 1, delay = 0, pan } = {}) {
  let k = Math.floor(Math.random() * HOOF_N);
  if (k === lastHoof) k = (k + 1 + Math.floor(Math.random() * (HOOF_N - 1))) % HOOF_N;
  lastHoof = k;
  const d = position ? exp.distanceTo(position) : 18;
  sound.play('pegasus-hoof', {
    delay,
    offset: k * HOOF_STEP,
    duration: HOOF_STEP,
    fade: 0.18,
    gain: HOOF_GAIN * SHOW_FX * Math.min(1.2, Math.max(0.2, Number(strength) || 1)) * Math.min(1.1, Math.pow(18 / Math.max(d, 1), 0.9)) * rnd(0.85, 1.05),
    rate: rnd(0.94, 1.06),
    pan: pan ?? (position ? 0.8 * exp.panFor(position) : 0),
  });
}
let hoovesWired = false;
function hoovesForShow() {
  const a = exp.animals;
  if (!a) return;
  if (typeof a.onHoof === 'function') {
    if (!hoovesWired) a.onHoof((e) => hoof(e || {}));
    hoovesWired = true;
    return;
  }
  // no footfall events: a gallop by the clock
  const P = 1 / 2.25;
  const beats = [[0, 1], [0.12, 0.85], [0.34, 1], [0.46, 0.8]];
  for (let t = 0.5; t < 3.45; t += P) {
    for (const [ph, st] of beats) {
      const at = t + ph * P;
      if (at > 3.5) break;
      const u = (at - 0.5) / 3;
      hoof({ delay: at, strength: st, pan: -0.75 + 1.5 * u });
    }
  }
}

let showWanted = false; // the button was tapped before the fireworks had arrived
exp.on('fireworksready', (fw) => {
  wireFireworkSound(fw);
  fw.bindDimmer(exp.u.u_treeDim); // lights down for the countdown
  if (exp._introDone) fw.setAmbient(true);
  if (params.has('show') || showWanted) setTimeout(fireworkShow, 300);
  showWanted = false;
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
// The show wants the tree standing: a tree still growing is brought to the end of its intro within
// about a second (the scene's own clock, exp.introTime, is moved on; the intro ends at 7.4 s), and a
// scattered tree (星河散开) gathers again.
const INTRO_END = 7.5;
async function readyTree(sec = 1) {
  if (exp.scatterTarget > 0) setScatter(false);
  if (exp._introDone || exp.frozen || exp.introTime >= INTRO_END) return;
  const from = exp.introTime;
  const t0 = performance.now();
  for (let k = 0; k < 1 && !exp._introDone; ) {
    await nextFrame();
    k = Math.min(1, (performance.now() - t0) / (sec * 1000));
    const e = k * k * (3 - 2 * k);
    exp.introTime = Math.max(exp.introTime, from + (INTRO_END - from) * e);
  }
}
async function fireworkShow() {
  const fw = exp.fireworks;
  if (!fw) {
    showWanted = true; // it starts as soon as they are here
    $('btn-fireworks').classList.add('busy');
    return;
  }
  if (showing) return;
  showing = true;
  openOnly(null);
  exp.orbit.resetLook(); // a raised gaze comes straight back to the default view
  // the music makes room for the show from the first count
  sound.duckForShow(true);
  const btn = $('btn-fireworks');
  btn.classList.add('busy');
  // Page text steps aside while the sky has the stage; the camera eases back to the standard view.
  exp.stageCamera?.(true);
  // the page text and the corner buttons step aside (style.css) until the last spark is down
  body.classList.add('fw-show');
  await readyTree();
  // 三·二·一 in glyph sparks whose strokes merge from one numeral into the next (fireworks.js); the
  // DOM countdown is only the fallback.
  const lead = fw.countdown ? await fw.countdown({ distance: exp.orbit?.baseDistance }).catch(() => 0) : 0;
  const box = $('countdown');
  if (!lead) body.classList.add('counting');
  const ticks = ['三', '二', '一'];
  for (let i = 0; i < ticks.length; i++) {
    if (!lead) {
      const el = document.createElement('span');
      el.textContent = ticks[i];
      el.dataset.text = ticks[i];
      box.replaceChildren(el);
    }
    sound.play('ui-chime', { gain: 0.8, rate: [1, 1.12, 1.26][i] });
    if (!lead) await sleep(1000);
    // the sparks are drawn on the scene clock: wait for it (it slows down with the frame rate)
    else for (let guard = 0; fw.countdownTime >= 0 && fw.countdownTime < (i + 1) * (lead / 3) && guard < 200; guard++) await sleep(20);
  }
  box.replaceChildren();
  body.classList.remove('counting');
  // (the firecracker string greets the 新春快乐 burst now, see wireFireworkSound: at the start it
  // ran under the pegasus and was heard as cramped hoofbeats)
  // The sky spells the page title; long titles fall back to the default greeting.
  const title = card.title.trim();
  const text = title && [...title].length <= 6 ? title : DEFAULT_CARD.title;
  const duration = fw.playShow({ text });
  exp.animals?.playShow?.();
  hoovesForShow();
  // Follow the show's own clock, which stops with the tab; the visible-time cap is only a safety net.
  await sleep(4000);
  let waited = 4;
  while ((fw.showPlaying || exp.animals?.playing) && waited < duration + 15) {
    await sleep(250);
    if (!document.hidden) waited += 0.25;
  }
  body.classList.remove('fw-show');
  exp.stageCamera?.(false);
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

// Reflect what is open: the settings button, the faded letter.
// (music-ui.js keeps the music button's own state.)
function syncOpen() {
  const p = panelOpen();
  btnSettings.setAttribute('aria-expanded', String(p));
  body.classList.toggle('panel-open', p || musicOpen());
}
// Open the panel, the music popover, or neither (null).
function openOnly(which) {
  panel.classList.toggle('hidden', which !== 'panel');
  if (which && slowLine()) panelFonts(); // wanted now
  if (which === 'music') music?.open();
  else if (musicOpen()) music.close();
  syncOpen();
}
btnSettings.addEventListener('click', () => openOnly(panelOpen() ? null : 'panel'));
// A small phone (coarse pointer, short side under 600 px, the same test as 横屏 below): the panel
// covers most of the picture there. Head units are coarse too but about 720 px short: a big screen.
const smallPhone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
// The panel folds away (its usual fade) so a change can be seen: after 星河散开 / 聚成灯树 / 重播开场
// everywhere, after a 显示 / 隐藏 toggle only on a small phone; big screens keep it open to try more.
const foldPanel = () => panelOpen() && openOnly(null);
const foldOnPhone = () => smallPhone && foldPanel();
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
inTurn(() => import('./music-ui.js'))
  .then(({ initMusicUI }) => {
    music = initMusicUI({ sound, button: btnMusic });
    if (params.has('music')) openOnly('music');
  })
  .catch((err) => console.warn('music popover unavailable:', err.message));

// 配色
const themesBox = $('themes');
// The page's interface colours follow the theme (themes.js: ui, uiTone); style.css registers them
// as colours, so a change of theme fades them over 0.3 s. Secondary and faint text are the main
// colour mixed toward the panel's ink at fixed ratios: the same contrast in every theme.
const UI_INK = [11, 13, 23];
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const towardInk = (rgb, k) => rgbHex(rgb.map((v, i) => UI_INK[i] + (v - UI_INK[i]) * k));
const rgba = (c, a) => `rgba(${c.join(', ')}, ${a})`;
function applyUiTone(t) {
  const u = t.uiTone || THEMES.gilded.uiTone;
  const main = hexRgb(t.ui);
  const vars = {
    '--ui': t.ui,
    '--ui-bright': u.bright,
    '--ui-soft': towardInk(main, 0.72),
    '--ui-faint': towardInk(main, 0.62),
    '--ui-line': rgba(u.line, 0.24),
    '--ui-line-strong': rgba(u.line, 0.56),
    '--ui-dim': rgba(u.line, 0.34),
    '--ui-fill': rgba(u.line, 0.15),
    '--ui-glow': rgba(u.glow, 0.38),
    '--ui-glow-soft': rgba(u.glow, 0.2),
    '--text': u.text,
    '--title-hi': u.title[0],
    '--title-mid': u.title[1],
    '--title-lo': u.title[2],
    '--title-glow': rgba(u.titleGlow, 0.42),
    '--title-glow-soft': rgba(u.titleGlow, 0.2),
  };
  const st = document.documentElement.style;
  for (const k in vars) st.setProperty(k, vars[k]);
}
function markTheme() {
  const t = THEMES[exp.themeId];
  for (const s of themesBox.children) s.classList.toggle('active', s.dataset.theme === exp.themeId);
  $('theme-name').textContent = t.name;
  applyUiTone(t);
}
for (const id of THEME_ORDER) {
  const t = THEMES[id];
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'swatch';
  b.dataset.theme = id;
  b.style.setProperty('--sw', t.swatch);
  b.title = t.name;
  b.setAttribute('aria-label', t.name);
  b.addEventListener('click', () => {
    exp.setTheme(id);
    store.set('glt.theme', id);
    document.documentElement.classList.add('ui-ease'); // fade from here on, not at load
    markTheme();
  });
  themesBox.appendChild(b);
}
markTheme();

function setScatter(on) {
  const b = $('btn-scatter');
  b.classList.toggle('active', on);
  b.textContent = on ? '聚成灯树' : '星河散开';
  exp.setScatter(on);
}
$('btn-scatter').addEventListener('click', (e) => {
  foldPanel();
  setScatter(!e.currentTarget.classList.contains('active'));
});
$('btn-replay').addEventListener('click', () => {
  foldPanel();
  exp.replayIntro();
  if (sound.running) sound.startMusic(performance.now(), { fromStart: true });
});
// ---------- 全屏 and 横屏 ----------
// 全屏: real fullscreen where the browser has it, and in any case the corner buttons fold into
// one small mark (#btn-unfold); iPhone Safari has no page fullscreen, so there it is only that.
const root = document.documentElement;
const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
const fsEnabled = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function enterFullscreen() {
  if (!fsEnabled() || fsElement()) return Promise.resolve(!!fsElement());
  const req = root.requestFullscreen || root.webkitRequestFullscreen;
  try {
    return Promise.resolve(req.call(root, { navigationUI: 'hide' })).then(() => true, () => false);
  } catch {
    return Promise.resolve(false);
  }
}
function exitFullscreen() {
  if (!fsElement()) return;
  try {
    Promise.resolve((document.exitFullscreen || document.webkitExitFullscreen).call(document)).catch(() => {});
  } catch {
    /* already out */
  }
}
function setImmersive(on) {
  body.classList.toggle('immersive', on);
  if (on) openOnly(null);
  markFull();
}
// #btn-unfold only brings the buttons back: the page stays fullscreen. There 全屏 reads 退出全屏, and
// the buttons fold away again by themselves once they have been left alone for a while.
const btnFull = $('btn-full');
const FOLD_MS = 8000;
let wantFull = false; // the visitor asked for 全屏 (横屏 goes fullscreen on its own account)
let foldTimer = 0;
const unfoldedFull = () => wantFull && !!fsElement() && !body.classList.contains('immersive');
function markFull() {
  btnFull.textContent = unfoldedFull() ? '退出全屏' : '全屏';
  clearTimeout(foldTimer);
  if (unfoldedFull()) foldTimer = setTimeout(foldAgain, FOLD_MS);
}
function foldAgain() {
  if (!unfoldedFull()) return;
  if (panelOpen() || musicOpen() || topRight.contains(document.activeElement?.closest?.(':focus-visible') || null)) markFull();
  else setImmersive(true);
}
window.addEventListener('pointerdown', () => unfoldedFull() && markFull(), { capture: true, passive: true });
btnFull.addEventListener('click', () => {
  if (unfoldedFull()) {
    wantFull = false;
    exitFullscreen();
    return;
  }
  wantFull = true;
  setImmersive(true);
  enterFullscreen();
});
$('btn-unfold').addEventListener('click', () => setImmersive(false));
// leaving fullscreen by Esc or a system gesture brings the buttons back
const onFsChange = () => {
  if (!fsElement()) wantFull = false;
  if (!fsElement() && !turn.locked) setImmersive(false);
  markFull();
  if (!fsElement() && turn.locked) endTurn();
};
document.addEventListener('fullscreenchange', onFsChange);
document.addEventListener('webkitfullscreenchange', onFsChange);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && body.classList.contains('immersive') && !fsElement()) setImmersive(false);
});

// 横屏 (phones only): lock the screen sideways where the browser can (Android, in fullscreen);
// iPhone cannot, so the page itself is turned a quarter (body.fake-landscape, see style.css),
// drawn at the landscape size, with drags and taps mapped into the turned frame (experience.js).
// Turning the phone for real ends the turned page. Head units are landscape already: no button.
const btnTurn = $('btn-turn');
const isPhone = smallPhone;
const turn = { locked: false, faked: false };
// Phones on their side, turned or for real (short and wide): a compact layout in style.css
// (body.short-land), and the scene moves the tree right to make room (experience.js).
const markShortLand = () => {
  const { w, h } = exp.viewSize();
  body.classList.toggle('short-land', w > h && h < 500);
};
markShortLand();
window.addEventListener('resize', markShortLand);
function sizeTurned() {
  root.style.setProperty('--tw', `${window.innerWidth}px`);
  root.style.setProperty('--th', `${window.innerHeight}px`);
}
function markTurn() {
  const on = turn.locked || turn.faked;
  btnTurn.textContent = on ? '竖屏' : '横屏';
  btnTurn.setAttribute('aria-pressed', String(on));
}
function setFaked(on) {
  if (turn.faked === on) return;
  turn.faked = on;
  if (on) sizeTurned();
  body.classList.toggle('fake-landscape', on);
  markTurn();
  // the canvas, camera and text layout follow the new frame
  window.dispatchEvent(new Event('resize'));
}
async function startTurn() {
  openOnly(null);
  const lock = screen.orientation?.lock;
  if (lock) {
    const wasFull = !!fsElement();
    await enterFullscreen();
    try {
      await screen.orientation.lock('landscape');
      turn.locked = true;
      markTurn();
      return;
    } catch {
      if (!wasFull) exitFullscreen();
    }
  }
  setFaked(true);
}
function endTurn() {
  if (turn.locked) {
    turn.locked = false;
    try {
      screen.orientation.unlock?.();
    } catch {
      /* nothing to undo */
    }
    if (!wantFull) exitFullscreen();
  }
  setFaked(false);
  markTurn();
}
if (!isPhone) btnTurn.remove();
else {
  btnTurn.addEventListener('click', () => (turn.locked || turn.faked ? endTurn() : startTurn()));
  window.addEventListener('resize', () => {
    if (!turn.faked) return;
    // the phone itself went sideways: the real thing replaces the turned page
    if (window.innerWidth > window.innerHeight) setFaked(false);
    else sizeTurned();
  });
}

// title and letter text, and which page texts show
const inTitle = $('in-title');
const inTo = $('in-to');
const inLetter = $('in-letter');
function fillFields() {
  inTitle.value = card.title;
  inTo.value = card.to;
  inLetter.value = card.lines.join('\n');
  markParts();
}
function markParts() {
  for (const [key, , id] of PARTS) {
    const b = $(id);
    b.setAttribute('aria-pressed', String(card[key]));
    if (!b.closest('.show-row')) b.textContent = card[key] ? '显示' : '隐藏';
  }
  const none = allHidden();
  $('tg-all').setAttribute('aria-pressed', String(!none));
  $('tg-all').textContent = none ? '显示全部' : '隐藏全部';
}
fillFields();
inTitle.addEventListener('input', () => {
  card.title = clean(inTitle.value, 14);
  applyTitle();
  saveCard();
});
for (const [key, , id] of PARTS) {
  $(id).addEventListener('click', () => {
    foldOnPhone();
    card[key] = !card[key];
    applyParts();
    markParts();
    saveCard();
  });
}
// 隐藏全部: every text on the page at once (标题 副标题 小标题 信笺); then it reads 显示全部
$('tg-all').addEventListener('click', () => {
  const on = allHidden();
  foldOnPhone();
  for (const [key] of PARTS) card[key] = on;
  applyParts();
  markParts();
  saveCard();
});
// 人影: the two under the tree (figures.js, loaded the first time they are shown). On until turned
// off in the settings, and the choice is remembered; ?figures (?figures=0) shows (hides) them for
// this visit.
const tgFigures = $('tg-figures');
const figuresLink = params.has('figures') ? !/^(0|off|false|no)$/i.test(params.get('figures')) : null;
let figures = null;
let figuresWanted = false;
let figuresLoading = null;
const showFigures = (on) => {
  figuresWanted = on;
  tgFigures.setAttribute('aria-pressed', String(on));
  if (figures) figures.setOn(on);
  else if (on && !figuresLoading) {
    figuresLoading = inTurn(() => import('./figures.js'))
      .then(({ Figures }) => {
        figures = exp.figures = new Figures(exp);
        // shown from the start: there from the first frame; turned on later: a short fade in
        figures.setOn(figuresWanted, exp.introTime < 1);
      })
      .catch((err) => console.warn('figures unavailable:', err.message));
  }
};
// they play with sparklers and firecrackers: a soft sizzle, a string going off at their side
exp.on('play', ({ kind, at, seconds }) => {
  const cracker = kind === 'cracker';
  const [name, len, gain] = cracker ? ['firecracker-string', 3.4, 0.3] : ['firework-strobe', 3, 0.07];
  for (let t = 0; t < seconds; t += len) {
    sound.play(name, { delay: at + t, gain: gain * (showing ? SHOW_FX : 1), pan: -0.35, duration: Math.min(len + 0.2, seconds - t + 0.3), fade: 0.4, rate: cracker ? 1 : 1.15 });
  }
});
// (a new key: under the old one, from when they were off at first, a '0' was no real choice)
showFigures(figuresLink ?? store.get('glt.people') !== '0');
tgFigures.addEventListener('click', () => {
  foldOnPhone();
  showFigures(!figuresWanted);
  store.set('glt.people', figuresWanted ? '1' : '0');
});
// 星名: names of the stars and constellations on the sky (starnames.js), on by default (owner, round 7)
const tgStars = $('tg-stars');
const showStars = (on) => {
  exp.starNames.setOn(on);
  tgStars.setAttribute('aria-pressed', String(on));
};
showStars(store.get('glt.stars') !== '0' || params.has('stars'));
tgStars.addEventListener('click', () => {
  foldOnPhone();
  showStars(!exp.starNames.on);
  store.set('glt.stars', exp.starNames.on ? '1' : '0');
});
const letterChanged = () => {
  card.to = clean(inTo.value, 20);
  card.lines = inLetter.value.split('\n').slice(0, 10).map((l) => clean(l, 24));
  saveCard();
  if (exp._introDone) typeLetter(true);
};
inTo.addEventListener('input', letterChanged);
inLetter.addEventListener('input', letterChanged);
// 确定: close the panel and write the letter out again, so the edit is seen being written
$('btn-retype').addEventListener('click', () => {
  openOnly(null);
  typeLetter(false);
});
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

if (exp.params.has('scatter')) {
  setScatter(true);
  exp.scatter = 1;
}

// ---------- the page is a picture, not a document ----------
// No text selection, no long-press menu, no page zoom (style.css does the rest); the panel's
// text fields keep theirs.
const isField = (t) => t instanceof Element && !!t.closest('input, textarea');
for (const type of ['selectstart', 'contextmenu']) {
  document.addEventListener(type, (e) => {
    if (!isField(e.target)) e.preventDefault();
  });
}
// iOS Safari pinches the whole page despite touch-action; its own gesture events can stop that
for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, (e) => e.preventDefault());

// ---------- the turned page: the panel and the music popover scroll by a drag in the turned frame ----------
// (the browser would scroll them along the screen's own axis, which is sideways on the turned page)
{
  let drag = null;
  const box = (t) => (t instanceof Element ? t.closest('#panel, #music-pop') : null);
  window.addEventListener('touchstart', (e) => {
    const el = body.classList.contains('fake-landscape') && e.touches.length === 1 ? box(e.target) : null;
    // (from a text field too: a plain tap still focuses it, only a drag scrolls)
    if (!el || e.target.closest?.('input[type=range]')) return (drag = null);
    // the turned frame's y is the screen's x, read right to left
    drag = { el, x: e.touches[0].clientX, v: 0, t: performance.now() };
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (!drag) return;
    const x = e.touches[0].clientX;
    const now = performance.now();
    const dy = drag.x - x;
    drag.el.scrollTop -= dy;
    drag.v = (-dy / Math.max(now - drag.t, 1)) * 0.8 + drag.v * 0.2;
    drag.x = x;
    drag.t = now;
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchend', () => {
    if (!drag) return;
    // a little glide after the finger lets go
    const { el } = drag;
    let v = drag.v * 16;
    drag = null;
    const glide = () => {
      if (Math.abs(v) < 0.3) return;
      el.scrollTop += v;
      v *= 0.93;
      requestAnimationFrame(glide);
    };
    requestAnimationFrame(glide);
  }, { passive: true });
}
if (params.has('panel')) openOnly('panel');

// Next in line on a slow connection (after the two people): the fireworks. Then the panels' own characters, and the horse and goat for the show
// (a module of its own; the page works without it).
inTurn(() => {
  fireworksTurn();
  return queue && Promise.race([new Promise((go) => exp.on('fireworksready', go)), new Promise((go) => setTimeout(go, 15000))]);
});
if (slowLine()) inTurn(panelFonts);
inTurn(starFonts).then(() => exp.starNames.measure());
inTurn(() => import('./animals.js')).then(({ Animals }) => { exp.animals = new Animals(exp); }).catch(() => {});
