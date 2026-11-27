// Service Worker بسيط: يخزّن واجهة التطبيق للفتح السريع، والبيانات دايماً من Firebase.
const CACHE = 'church-store-v1';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // لا نتدخل في طلبات Firebase / Google APIs (بيانات حيّة)
  if (/googleapis\.com|firebaseio\.com|firestore|identitytoolkit|securetoken/.test(url.hostname) && !/fonts\./.test(url.hostname)) return;
  // الصفحة: الشبكة أولاً ثم الكاش (عشان التحديثات توصل)
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // باقي الملفات: الكاش أولاً ثم الشبكة مع التخزين
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.status === 200 || r.type === 'opaque')) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
    return r;
  }).catch(() => hit)));
});
