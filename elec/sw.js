// 전기안전 점검 앱 오프라인 캐시 (elec/ 폴더 범위만 사용)
const CACHE = 'elec-inspect-v1';
const FILES = ['./전기안전점검.html', './manifest.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('elec-inspect') && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// 네트워크 우선, 실패 시 캐시 (업데이트가 바로 반영되도록)
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request)));
});
