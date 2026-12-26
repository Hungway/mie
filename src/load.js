// Loading helpers for main.js: the font subsets the first frame does not need, and the service
// worker (../sw.js) that keeps the site on the device for the next visit.

const params = new URLSearchParams(location.search);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Is this a slow line? Measured on the files the page has just loaded (scripts, first fonts): bytes
// per second from the first request to the last byte, the ones from a cache left out. When there is
// too little to go by (all of it cached), what was measured in the last hours counts.
const SLOW = 200 * 1024;
let slow = null;
export function slowLine() {
  if (slow !== null) return slow;
  if (params.has('slow')) return (slow = true);
  const KEY = 'glt.slow';
  let bytes = 0;
  let from = Infinity;
  let to = 0;
  try {
    for (const r of performance.getEntriesByType('resource')) {
      if (!(r.transferSize > 1000) || !r.responseEnd || !/\.(js|woff2)(\?|$)/.test(r.name)) continue;
      bytes += r.transferSize;
      from = Math.min(from, r.startTime);
      to = Math.max(to, r.responseEnd);
    }
  } catch {
    /* no timing here: taken for a normal line; audio.js still notices when no music comes */
  }
  slow = false;
  try {
    if (bytes > 60000) {
      slow = (bytes / Math.max(1, to - from)) * 1000 < SLOW;
      if (slow) localStorage.setItem(KEY, String(Date.now()));
      else localStorage.removeItem(KEY);
    } else slow = Date.now() - Number(localStorage.getItem(KEY) || 0) < 6 * 3600e3;
  } catch {
    /* storage blocked */
  }
  return slow;
}

// fonts.css (in index.html) has only the glyphs of the intro's default texts. The other subsets
// are declared in fonts-more.css, added here once the scripts are in so the downloads never
// compete with them. Resolves when that sheet is in (or failed).
let moreFonts = null;
export function loadMoreFonts() {
  if (moreFonts) return moreFonts;
  moreFonts = new Promise((resolve) => {
    try {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = new URL('../fonts/fonts-more.css', import.meta.url).href;
      link.onload = link.onerror = () => resolve();
      (document.head || document.documentElement).appendChild(link);
    } catch {
      resolve(); // no place for the sheet: the intro's own subsets are already in
    }
  });
  return moreFonts;
}

// The panels and the music list use characters of the core file, the star names also one of their own.
// Until these are in they are set in one system font (body.fonts-late, body.stars-late, style.css):
// never two fonts within a word.
export function panelFonts() {
  return loadMoreFonts()
    .then(() => document.fonts.load('400 14px "LXGW WenKai"', '显示'))
    .then((faces) => faces.length && document.body.classList.remove('fonts-late'))
    .catch(() => {});
}

export function starFonts() {
  return panelFonts()
    .then(() => document.fonts.load('400 12px "LXGW WenKai"', '氐'))
    .then((faces) => faces.length && document.body.classList.remove('stars-late'))
    .catch(() => {});
}

// Resolves when `text` can be drawn in `font` (a CSS font shorthand), or after `ms` at the latest,
// so a title or letter is never held back for long by a slow or failing font.
export function fontReady(font, text, ms = 5000) {
  let load = null;
  try {
    load = document.fonts?.load;
  } catch {
    /* fonts API locked down */
  }
  if (!load) return Promise.resolve();
  // a slow line: the first fonts have the default texts; the rest comes after the first music (main.js)
  const ready = (slowLine() && !moreFonts ? Promise.resolve() : loadMoreFonts())
    .then(() => document.fonts.load(font, text))
    .catch(() => {});
  return Promise.race([ready, wait(ms)]);
}

// Register the service worker, once, when `after` resolves (main.js: the intro is done, so it never
// competes with the first load). Not on localhost / 127.0.0.1 unless the link has ?sw (so a
// local preview always serves the files on disk), and never with ?nosw; in those cases a worker
// left from earlier is removed with its caches. Browsers without service workers, or where
// registering fails (some in-app and car browsers), simply load from the network as before.
let registered = false;
export function registerWorker(after = Promise.resolve()) {
  if (registered) return;
  registered = true;
  // In some in-app webviews (WeChat's XWeb among them) even reading navigator.serviceWorker
  // throws, or the worker API is there and refuses to work: the page must simply load from the
  // network then, so every step of this is optional and silent.
  let sw = null;
  try {
    sw = navigator.serviceWorker;
  } catch {
    /* no worker API reachable: network loading, as on a browser without service workers */
  }
  if (!sw || !window.isSecureContext) return;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (params.has('nosw') || (local && !params.has('sw'))) {
    try {
      sw.getRegistrations?.()
        .then((list) => list.forEach((r) => r.unregister()))
        .catch(() => {});
    } catch {
      /* nothing registered, or the API refuses */
    }
    try {
      window.caches
        ?.keys()
        .then((keys) => keys.filter((k) => k.startsWith('glt-')).forEach((k) => caches.delete(k)))
        .catch(() => {});
    } catch {
      /* no cache storage */
    }
    return;
  }
  const build = document.querySelector('meta[name="glt-build"]')?.content || 'dev';
  // A worker of this page's build that waits behind an older one (the same tab was reloaded
  // after a deploy): let it take over, so this page and the next come from the new cache.
  const nudge = (w) => {
    try {
      w && w.postMessage({ type: 'glt-activate', build });
    } catch {
      /* a worker that refuses the message changes nothing for this page */
    }
  };
  after
    .then(() => sw.register(new URL('../sw.js', import.meta.url).href))
    .then((reg) => {
      nudge(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => w.state === 'installed' && nudge(w));
      });
    })
    .catch(() => {});
}
