// Generated at build time by prepare-pages.mjs. Do not edit the built copy.
//
// Serves Clarity's own page and code from this device, so opening the app does
// not wait on the network. Task data and Google requests are never handled here.
const PREFIX = "clarity-shell-";
const CACHE = PREFIX + __VERSION__;
const BASE = __BASE__;
const ASSETS = __ASSETS__;
// The page is embedded so it always matches the code cached with it.
const PAGE = __PAGE__;

self.addEventListener("install", (event) => {
  // addAll is all-or-nothing: if any file fails, the previous version stays.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Keep one earlier version for a page that was mid-load during the update.
    const old = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE);
    await Promise.all(old.slice(0, -1).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;

  if (request.mode === "navigate") {
    if (/\.[a-z0-9]+$/i.test(url.pathname) && !url.pathname.endsWith(".html")) return;
    event.respondWith(new Response(PAGE, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
    return;
  }

  const cacheable = ASSETS.includes(url.pathname) || url.pathname.startsWith(`${BASE}assets/`);
  if (!cacheable) return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true, ignoreVary: true }).then((saved) => saved ?? fetch(request)),
  );
});
