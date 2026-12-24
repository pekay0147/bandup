// Network first for everything (so updates show right away), cache as the offline fallback.
const VERSION = "bandup-1798085711";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (e.request.cache === "no-store" || /\/data\/students\//.test(url.pathname)) return;
  if (/\.mp4$/.test(url.pathname)) return; // 영상은 브라우저가 직접 받아요 (iOS 구간 요청)
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.status === 200) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
