// DIORAMA DRIFT: keeps one copy of the game page, so the game still starts with no network.
// The page is asked from the network first, every time, past the browser's own ten-minute copy: a friend race needs
// both players on the same build. The saved copy is used only when the network fails or has not answered in WAIT ms.
const CACHE = 'dd-page-v1', PAGE = './', WAIT = 4000;
const ROOT = new URL(PAGE, self.location).pathname;

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.add(PAGE)).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const path = new URL(e.request.url).pathname;
  if (e.request.mode !== 'navigate' || (path !== ROOT && path !== ROOT + 'index.html')) return;   // the game is one page; nothing else is kept
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(PAGE);
    // every address of the game (an invite link too) is the same page, so one request and one saved copy serve them all
    const fresh = fetch(PAGE, { cache: 'no-cache' }).then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      e.waitUntil(cache.put(PAGE, res.clone()).catch(() => {}));
      return res;
    });
    if (!saved) return fresh.catch(() => Response.error());
    e.waitUntil(fresh.catch(() => {}));   // if the saved copy went out, the new one still lands for next time
    return Promise.race([fresh, new Promise((r) => setTimeout(r, WAIT))]).then((res) => res || saved, () => saved);
  })());
});
