// Loading helpers for main.js: the font subsets the first frame does not need, and the service
// worker (../sw.js) that keeps the site on the device for the next visit.

const params = new URLSearchParams(location.search);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// fonts.css (in index.html) has only the glyphs of the intro's default texts. The other subsets
// are declared in fonts-more.css, added here once the scripts are in so the downloads never
// compete with them. Resolves when that sheet is in (or failed).
let moreFonts = null;
export function loadMoreFonts() {
  if (moreFonts) return moreFonts;
  moreFonts = new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('../fonts/fonts-more.css', import.meta.url).href;
    link.onload = link.onerror = () => resolve();
    document.head.appendChild(link);
  });
  return moreFonts;
}

// Resolves when `text` can be drawn in `font` (a CSS font shorthand), or after `ms` at the latest,
// so a title or letter is never held back for long by a slow or failing font.
export function fontReady(font, text, ms = 5000) {
  if (!document.fonts?.load) return Promise.resolve();
  const ready = loadMoreFonts().then(() => document.fonts.load(font, text)).catch(() => {});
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
  const sw = navigator.serviceWorker;
  if (!sw || !window.isSecureContext) return;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (params.has('nosw') || (local && !params.has('sw'))) {
    sw.getRegistrations?.()
      .then((list) => list.forEach((r) => r.unregister()))
      .catch(() => {});
    window.caches
      ?.keys()
      .then((keys) => keys.filter((k) => k.startsWith('glt-')).forEach((k) => caches.delete(k)))
      .catch(() => {});
    return;
  }
  const build = document.querySelector('meta[name="glt-build"]')?.content || 'dev';
  // A worker of this page's build that waits behind an older one (the same tab was reloaded
  // after a deploy): let it take over, so this page and the next come from the new cache.
  const nudge = (w) => w && w.postMessage({ type: 'glt-activate', build });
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
