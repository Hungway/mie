// Service worker: makes the second and later visits load from the device.
//  - the page (navigations): network first, always revalidated, so a new deploy shows at once;
//    the cached copy when the network fails or takes longer than NAV_TIMEOUT
//  - everything else on this origin: cache first, from a cache named after the build
//  - only complete GETs are cached (no Range header, status 200); ranged requests pass untouched
//  - a page whose build differs from this worker's (a deploy this worker predates) gets every
//    file from the network, so new HTML never runs with old scripts
// VERSION and the file lists are written by tools/stamp-version.mjs at deploy time. Unstamped
// ('dev'), the worker caches nothing and the browser handles every request itself.

// <stamp>
const VERSION = '7d974c7601';
const SHELL = [
  './',
  './favicon-32.png',
  './favicon.ico',
  './favicon.svg',
  './fonts/fonts-more.css',
  './fonts/fonts.css',
  './fonts/mashanzheng-note.woff2',
  './fonts/notoserif400-fixed.woff2',
  './fonts/notoserif600-core.woff2',
  './fonts/notoserif600-first.woff2',
  './fonts/wenkai-core.woff2',
  './fonts/wenkai-first.woff2',
  './fonts/zhimangxing-glyphs.woff2',
  './manifest.webmanifest',
  './music.css',
  './src/animals-shaders.js',
  './src/animals.js',
  './src/audio.js',
  './src/controls.js',
  './src/diag.js',
  './src/experience.js',
  './src/figures-act.js',
  './src/figures-art.js',
  './src/figures-solid.js',
  './src/figures-time.js',
  './src/figures-traced.js',
  './src/figures.js',
  './src/fireworks-shaders.js',
  './src/fireworks.js',
  './src/load.js',
  './src/main.js',
  './src/meteors.js',
  './src/music-ui.js',
  './src/post.js',
  './src/scenery.js',
  './src/shaders.js',
  './src/starnames.js',
  './src/themes.js',
  './src/tree.js',
  './src/util.js',
  './style.css',
  './vendor/three.core.min.js',
  './vendor/three.module.min.js',
];
const EXTRA = [
  './audio/dengshi.m4a',
  './audio/dengshi.mp3',
  './audio/sfx/firecracker-string.m4a',
  './audio/sfx/firecracker-string.mp3',
  './audio/sfx/firework-burst-big-2.m4a',
  './audio/sfx/firework-burst-big-2.mp3',
  './audio/sfx/firework-burst-big.m4a',
  './audio/sfx/firework-burst-big.mp3',
  './audio/sfx/firework-burst-small-2.m4a',
  './audio/sfx/firework-burst-small-2.mp3',
  './audio/sfx/firework-burst-small.m4a',
  './audio/sfx/firework-burst-small.mp3',
  './audio/sfx/firework-crackle.m4a',
  './audio/sfx/firework-crackle.mp3',
  './audio/sfx/firework-dragon.m4a',
  './audio/sfx/firework-dragon.mp3',
  './audio/sfx/firework-fall.m4a',
  './audio/sfx/firework-fall.mp3',
  './audio/sfx/firework-lift.m4a',
  './audio/sfx/firework-lift.mp3',
  './audio/sfx/firework-pops.m4a',
  './audio/sfx/firework-pops.mp3',
  './audio/sfx/firework-split.m4a',
  './audio/sfx/firework-split.mp3',
  './audio/sfx/firework-strobe.m4a',
  './audio/sfx/firework-strobe.mp3',
  './audio/sfx/pegasus-hoof.m4a',
  './audio/sfx/pegasus-hoof.mp3',
  './audio/sfx/ui-chime.m4a',
  './audio/sfx/ui-chime.mp3',
  './audio/theme.m4a',
  './audio/theme.mp3',
  './audio/xueshan.m4a',
  './audio/xueshan.mp3',
  './audio/yuanye.m4a',
  './audio/yuanye.mp3',
  './fonts/notoserif600-common-00.woff2',
  './fonts/notoserif600-common-01.woff2',
  './fonts/notoserif600-common-02.woff2',
  './fonts/notoserif600-common-03.woff2',
  './fonts/notoserif600-common-04.woff2',
  './fonts/notoserif600-common-05.woff2',
  './fonts/notoserif600-common-06.woff2',
  './fonts/notoserif600-common-07.woff2',
  './fonts/notoserif600-common-08.woff2',
  './fonts/notoserif600-common-09.woff2',
  './fonts/notoserif600-common-10.woff2',
  './fonts/notoserif600-common-11.woff2',
  './fonts/notoserif600-common-12.woff2',
  './fonts/notoserif600-common-13.woff2',
  './fonts/notoserif600-common-14.woff2',
  './fonts/notoserif600-common-15.woff2',
  './fonts/notoserif600-common-16.woff2',
  './fonts/notoserif600-common-17.woff2',
  './fonts/notoserif600-common-18.woff2',
  './fonts/notoserif600-common-19.woff2',
  './fonts/wenkai-common-00.woff2',
  './fonts/wenkai-common-01.woff2',
  './fonts/wenkai-common-02.woff2',
  './fonts/wenkai-common-03.woff2',
  './fonts/wenkai-common-04.woff2',
  './fonts/wenkai-common-05.woff2',
  './fonts/wenkai-common-06.woff2',
  './fonts/wenkai-common-07.woff2',
  './fonts/wenkai-common-08.woff2',
  './fonts/wenkai-common-09.woff2',
  './fonts/wenkai-common-10.woff2',
  './fonts/wenkai-common-11.woff2',
  './fonts/wenkai-common-12.woff2',
  './fonts/wenkai-common-13.woff2',
  './fonts/wenkai-common-14.woff2',
  './fonts/wenkai-common-15.woff2',
  './fonts/wenkai-common-16.woff2',
  './fonts/wenkai-common-17.woff2',
  './fonts/wenkai-common-18.woff2',
  './fonts/wenkai-common-19.woff2',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512-maskable.png',
  './icons/icon-512.png',
];
// </stamp>

const PREFIX = 'glt-';
const CACHE = PREFIX + VERSION;
const DEV = VERSION === 'dev';
const NAV_TIMEOUT = 3500;
const BUILD_RE = /<meta\s+name="glt-build"\s+content="([^"]*)"/;
const stale = new Set(); // clients running a page from another build
let staleAll = false; // the same, for browsers without resultingClientId

self.addEventListener('install', (event) => {
  if (DEV) return void self.skipWaiting();
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // revalidate, so a file left in the HTTP cache by an older deploy is not taken for this one
      await cache.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })));
      // large files (music, effects, the big font subsets): only if the browser already has them
      await Promise.all(
        EXTRA.map((u) =>
          fetch(u, { cache: 'only-if-cached', mode: 'same-origin' })
            .then((res) => (complete(res) ? cache.put(u, res) : null))
            .catch(() => null)
        )
      );
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)));
      // a first visit runs uncontrolled; taking it over lets its later downloads (music) be kept
      await self.clients.claim();
    })()
  );
});

// A page of this worker's build, the only window open, asks it to take over at once (main.js
// sends this when it finds this worker waiting): it then serves that page from its own cache.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'glt-activate' || event.data.build !== VERSION || DEV) return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      if (list.length <= 1) return self.skipWaiting();
    })
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (DEV || req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') return void event.respondWith(page(event));
  if (url.pathname === new URL('./sw.js', self.location).pathname) return;
  if (staleAll || stale.has(event.clientId)) return void event.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
  event.respondWith(cacheFirst(req));
});

function complete(res) {
  return !!res && res.status === 200 && res.type === 'basic' && !res.headers.has('content-range');
}

async function cacheFirst(req) {
  // gone: the page cleared it (?nosw) and this worker is on its way out; do not bring it back
  if (!(await caches.has(CACHE))) return fetch(req);
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (complete(res)) cache.put(req, res.clone()).catch(() => {});
  return res;
}

// Network first for the page. The page is read whole (a few KB) to check its build before any
// of its files are asked for.
async function page(event) {
  const req = event.request;
  if (!(await caches.has(CACHE))) return fetch(req);
  const cache = await caches.open(CACHE);
  const key = new URL(req.url);
  key.search = '';
  key.hash = '';
  const cached = () => cache.match(key.href, { ignoreVary: true }).then((r) => r || cache.match(new URL('./', self.location).href, { ignoreVary: true }));
  const headers = { 'Content-Type': 'text/html; charset=utf-8' };
  const net = (async () => {
    const res = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
    if (!complete(res) || !(res.headers.get('content-type') || '').includes('text/html')) return res;
    const text = await res.text();
    const build = (BUILD_RE.exec(text) || [])[1];
    if (build !== VERSION) {
      if (event.resultingClientId) stale.add(event.resultingClientId);
      else staleAll = true;
    } else {
      await cache.put(key.href, new Response(text, { headers })).catch(() => {});
    }
    return new Response(text, { status: 200, headers });
  })();
  net.catch(() => {});
  const timeout = new Promise((resolve) => setTimeout(resolve, NAV_TIMEOUT));
  const first = await Promise.race([net.catch(() => null), timeout]);
  if (first) return first;
  // the network failed or is slow: the cached page (same build as the cached files) if there is one
  const hit = await cached();
  if (hit) return hit;
  return net;
}
