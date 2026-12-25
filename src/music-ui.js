// The music popover under the top-right buttons: choose one of the four pieces, set the music and
// effects volume. main.js decides when it opens and closes (the button click and outside taps),
// since it shares the corner with the settings panel.
import { TRACKS } from './audio.js';

const TRACK_KEY = 'glt.track';

// The piece chosen on an earlier visit, for new Sound(base, { track: savedTrack() }).
export function savedTrack() {
  try {
    const s = localStorage.getItem(TRACK_KEY);
    const n = Number(s);
    if (s !== null && Number.isInteger(n) && n >= 0 && n < TRACKS.length) return n;
  } catch {
    /* storage blocked */
  }
  return 0;
}

function saveTrack(i) {
  try {
    localStorage.setItem(TRACK_KEY, String(i));
  } catch {
    /* storage blocked */
  }
}

// A speaker in the stroke of the top-right icons; muted, a slash crosses it and its waves fade.
const SPEAKER = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M3.5 9.5h3.2L11.5 5.5v13l-4.8-4H3.5z"/>
  <path class="mp-waves" d="M15.6 9.2a4 4 0 0 1 0 5.6M18.4 6.6a7.6 7.6 0 0 1 0 10.8"/>
  <path class="mp-slash-gap" d="M3 3l18 18"/>
  <path class="mp-slash" d="M3 3l18 18"/>
</svg>`;

// The lock screen's and Control Center's Now Playing card (Media Session API): the piece's name,
// 星河灯树, the icon; play / pause the music, previous / next piece. Only the music drives it: the
// effects and the mute leave it as it is. Skipped where the browser has no Media Session.
const ARTWORK = [
  { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
  { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
];
function initNowPlaying(sound, step) {
  const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : null;
  if (!ms) return;
  const handle = (action, fn) => {
    try {
      ms.setActionHandler(action, fn);
    } catch {
      /* this action isn't known here */
    }
  };
  handle('play', () => {
    sound.unlock();
    sound.playMusic();
  });
  handle('pause', () => sound.pauseMusic());
  handle('previoustrack', () => step(-1));
  handle('nexttrack', () => step(1));
  for (const a of ['stop', 'seekbackward', 'seekforward', 'seekto', 'skipad']) handle(a, null);
  let shown = -1;
  const sync = () => {
    const playing = sound.playingTrack;
    const idx = playing >= 0 && !sound.musicPaused ? playing : sound.track;
    if (idx !== shown && typeof MediaMetadata === 'function') {
      try {
        // (on a slow line the cover, 130 KB, waits until the music is in)
        const card = (artwork) => new MediaMetadata({ title: TRACKS[idx].title, artist: '星河灯树', album: '丁未新春', artwork });
        ms.metadata = card(sound.slow ? [] : ARTWORK);
        if (sound.slow) sound.lineFree().then(() => shown === idx && (ms.metadata = card(ARTWORK)));
        shown = idx;
      } catch {
        /* no metadata here */
      }
    }
    const state = sound.musicPaused ? 'paused' : playing >= 0 ? 'playing' : 'none';
    try {
      if (ms.playbackState !== state) ms.playbackState = state;
    } catch {
      /* read-only here */
    }
  };
  sound.onMusicChange(sync);
  sync();
}

export function initMusicUI({ sound, button }) {
  const el = document.createElement('div');
  el.id = 'music-pop';
  el.className = 'music-pop hidden';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', '配乐');
  el.innerHTML = `
    <div class="mp-head">
      <span class="mp-label">配乐</span>
      <span class="mp-now"></span>
      <span class="mp-eq" aria-hidden="true"><i></i><i></i><i></i></span>
    </div>
    <div class="mp-tracks" role="group" aria-label="曲目"></div>
    <div class="mp-sep" aria-hidden="true"></div>
    <div class="mp-sliders">
      <div class="mp-row">
        <span class="mp-name" aria-hidden="true">音乐</span>
        <input class="mp-range" data-kind="music" type="range" min="0" max="100" step="1" aria-label="音乐音量" />
        <button class="mp-mute" data-kind="music" type="button" aria-label="音乐静音" aria-pressed="false"><span class="mp-val" aria-hidden="true"></span>${SPEAKER}</button>
      </div>
      <div class="mp-row">
        <span class="mp-name" aria-hidden="true">音效</span>
        <input class="mp-range" data-kind="fx" type="range" min="0" max="100" step="1" aria-label="音效音量" />
        <button class="mp-mute" data-kind="fx" type="button" aria-label="音效静音" aria-pressed="false"><span class="mp-val" aria-hidden="true"></span>${SPEAKER}</button>
      </div>
    </div>`;
  document.body.appendChild(el);

  const nowEl = el.querySelector('.mp-now');
  const list = el.querySelector('.mp-tracks');
  const [musicIn, fxIn] = el.querySelectorAll('.mp-range');
  const [musicVal, fxVal] = el.querySelectorAll('.mp-val');
  const [musicMute, fxMute] = el.querySelectorAll('.mp-mute');
  const [musicRow, fxRow] = el.querySelectorAll('.mp-row');

  let isOpen = false;
  let loading = -1; // the piece being switched to
  let ticker = 0;
  const status = TRACKS.map(() => null); // 'ready' | 'missing' | null (not asked yet)

  const chips = TRACKS.map((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip mp-track';
    const name = document.createElement('span');
    name.className = 'mp-title';
    name.textContent = t.title;
    const tag = document.createElement('span');
    tag.className = 'mp-tag';
    b.append(name, tag);
    b.addEventListener('click', () => choose(i));
    list.appendChild(b);
    return { b, tag };
  });

  function render() {
    const cur = sound.track;
    const playing = sound.playingTrack;
    const title = TRACKS[playing >= 0 ? playing : cur]?.title ?? '';
    if (nowEl.textContent !== title) nowEl.textContent = title;
    chips.forEach(({ b, tag }, i) => {
      const missing = status[i] === 'missing';
      b.classList.toggle('active', i === cur && !missing);
      b.classList.toggle('missing', missing);
      b.classList.toggle('loading', i === loading);
      b.disabled = missing;
      b.setAttribute('aria-pressed', String(i === cur));
      if (i === loading) b.setAttribute('aria-busy', 'true');
      else b.removeAttribute('aria-busy');
      const text = missing ? '制作中' : '';
      if (tag.textContent !== text) tag.textContent = text;
    });
    el.classList.toggle('playing', isOpen && sound.running && playing >= 0 && sound.musicVolume > 0 && !sound.musicMuted);
  }

  function paint(input, out, v) {
    const pct = Math.round(v * 100);
    input.value = String(pct);
    input.style.setProperty('--p', String(pct / 100));
    input.setAttribute('aria-valuetext', `${pct}%`);
    out.textContent = `${pct}%`;
  }

  // a muted row keeps its slider and number; its button dims
  function paintMute() {
    for (const [row, b, on] of [
      [musicRow, musicMute, sound.musicMuted],
      [fxRow, fxMute, sound.fxMuted],
    ]) {
      row.classList.toggle('muted', on);
      b.setAttribute('aria-pressed', String(on));
    }
  }

  function syncButton() {
    button.classList.toggle('muted', sound.musicVolume === 0 || sound.musicMuted);
    button.setAttribute('aria-expanded', String(isOpen));
  }

  async function choose(i) {
    if (status[i] === 'missing' || i === loading) return;
    sound.unlock();
    if (i === sound.track && loading < 0) {
      if (sound.musicPaused) sound.playMusic(); // paused from the lock screen: its chip plays it again
      return;
    }
    loading = i;
    render();
    const ok = await sound.setTrack(i);
    if (loading === i) loading = -1;
    if (ok && sound.track === i) saveTrack(i);
    if (!ok) status[i] = await sound.trackStatus(i); // missing, or a later click won
    render();
  }

  function refreshStatus() {
    TRACKS.forEach((_, i) =>
      sound.trackStatus(i).then((s) => {
        if (status[i] === s) return;
        status[i] = s;
        render();
      })
    );
  }

  musicIn.addEventListener('input', () => {
    sound.unlock();
    sound.setMusicVolume(musicIn.valueAsNumber / 100);
    paint(musicIn, musicVal, sound.musicVolume);
    paintMute();
    syncButton();
    render();
  });
  fxIn.addEventListener('input', () => {
    sound.unlock();
    sound.setFxVolume(fxIn.valueAsNumber / 100);
    paint(fxIn, fxVal, sound.fxVolume);
    paintMute();
  });
  // let the new effects level be heard once the slider is let go
  fxIn.addEventListener('change', () => sound.play('ui-chime', { gain: 0.7 }));

  musicMute.addEventListener('click', () => {
    sound.setMusicMuted(!sound.musicMuted);
    paintMute();
    syncButton();
    render();
  });
  fxMute.addEventListener('click', () => {
    sound.setFxMuted(!sound.fxMuted);
    paintMute();
    if (!sound.fxMuted) sound.play('ui-chime', { gain: 0.7 }); // back on: heard at once
  });

  function open() {
    isOpen = true;
    paint(musicIn, musicVal, sound.musicVolume);
    paint(fxIn, fxVal, sound.fxVolume);
    paintMute();
    el.classList.remove('hidden');
    syncButton();
    render();
    refreshStatus();
    // the music may start, switch or fall back while this is open
    clearInterval(ticker);
    ticker = setInterval(render, 600);
  }

  function close() {
    isOpen = false;
    clearInterval(ticker);
    el.classList.add('hidden');
    syncButton();
    render();
  }

  // the next / previous piece for the lock screen's buttons, past any known to be missing
  function step(d) {
    const from = loading >= 0 ? loading : sound.track;
    for (let k = 1; k < TRACKS.length; k++) {
      const i = (((from + d * k) % TRACKS.length) + TRACKS.length) % TRACKS.length;
      if (status[i] !== 'missing') return choose(i);
    }
  }
  initNowPlaying(sound, step);

  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', el.id);
  paint(musicIn, musicVal, sound.musicVolume);
  paint(fxIn, fxVal, sound.fxVolume);
  paintMute();
  syncButton();
  render();

  return {
    el,
    open,
    close,
    toggle: () => (isOpen ? close() : open()),
    get isOpen() {
      return isOpen;
    },
  };
}
