// Cache only versioned/static assets. Never cache authenticated pages,
// Next.js data/RSC payloads, or API responses in a shared PWA cache.
const CACHE_NAME = "gateops-static-v2";
const PRECACHE = [
  "/manifest.json",
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
  "/icons/maskable.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("gateops-") && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Never cache API responses, authenticated routes, navigations, or Next.js
  // flight/RSC requests. They must always reflect the current server session.
  if (url.pathname.startsWith("/api/") ||
      url.pathname.startsWith("/_next/") ||
      request.mode === "navigate" ||
      request.headers.has("RSC") ||
      url.searchParams.has("_rsc")) {
    return;
  }

  const isStaticAsset = /\.(?:css|js|mjs|png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(url.pathname);
  if (!isStaticAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    const network = fetch(request).then((response) => {
      if (response.ok && response.type === "basic") cache.put(request, response.clone());
      return response;
    });
    return cached || network;
  })());
});
