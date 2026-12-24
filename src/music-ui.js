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
        <span class="mp-val" aria-hidden="true"></span>
      </div>
      <div class="mp-row">
        <span class="mp-name" aria-hidden="true">音效</span>
        <input class="mp-range" data-kind="fx" type="range" min="0" max="100" step="1" aria-label="音效音量" />
        <span class="mp-val" aria-hidden="true"></span>
      </div>
    </div>`;
  document.body.appendChild(el);

  const nowEl = el.querySelector('.mp-now');
  const list = el.querySelector('.mp-tracks');
  const [musicIn, fxIn] = el.querySelectorAll('.mp-range');
  const [musicVal, fxVal] = el.querySelectorAll('.mp-val');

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
    el.classList.toggle('playing', isOpen && sound.running && playing >= 0 && sound.musicVolume > 0);
  }

  function paint(input, out, v) {
    const pct = Math.round(v * 100);
    input.value = String(pct);
    input.style.setProperty('--p', String(pct / 100));
    input.setAttribute('aria-valuetext', `${pct}%`);
    out.textContent = `${pct}%`;
  }

  function syncButton() {
    button.classList.toggle('muted', sound.musicVolume === 0);
    button.setAttribute('aria-expanded', String(isOpen));
  }

  async function choose(i) {
    if (status[i] === 'missing' || i === loading) return;
    sound.unlock();
    if (i === sound.track && loading < 0) return;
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
    syncButton();
    render();
  });
  fxIn.addEventListener('input', () => {
    sound.unlock();
    sound.setFxVolume(fxIn.valueAsNumber / 100);
    paint(fxIn, fxVal, sound.fxVolume);
  });
  // let the new effects level be heard once the slider is let go
  fxIn.addEventListener('change', () => sound.play('ui-chime', { gain: 0.7 }));

  function open() {
    isOpen = true;
    paint(musicIn, musicVal, sound.musicVolume);
    paint(fxIn, fxVal, sound.fxVolume);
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

  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', el.id);
  paint(musicIn, musicVal, sound.musicVolume);
  paint(fxIn, fxVal, sound.fxVolume);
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
