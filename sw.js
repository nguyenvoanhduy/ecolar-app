/* Chạy nền trên điện thoại: giữ sẵn khung app để mở nhanh, và hiện thông báo khi app đang đóng. */
const KHO = 'ecolar-3.7.1', KHUNG = ['./', 'vue.js', 'manifest.webmanifest', 'icon-192.png', 'badge.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(KHO).then(c => c.addAll(KHUNG)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== KHO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;   // dữ liệu luôn lấy trực tiếp, không lưu trên máy
  if (e.request.mode === 'navigate') {
    // Mạng nhanh thì lấy bản mới nhất. Quá 0,8 giây hoặc mất mạng thì mở ngay bản đã lưu, bản mới tải ngầm cho lần sau
    const moi = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(KHO).then(k => k.put('./', c)); } return r; });
    e.waitUntil(moi.catch(() => {}));
    e.respondWith(Promise.race([moi, new Promise((_, no) => setTimeout(no, 800))]).catch(() => caches.match('./').then(r => r || moi)));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});

self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.t || 'Ecolar', { body: d.b || 'Bạn có thông báo mới.', icon: 'icon-192.png', badge: 'badge.png', tag: (d.l || '') + (d.id || Date.now()), data: { loai: d.l || '', id: d.id || '' } }),
    self.clients.matchAll({ type: 'window' }).then(l => l.forEach(c => c.postMessage({ moi: true })))
  ]));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const x = e.notification.data || {};
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    if (l.length) { l[0].postMessage({ mo: x }); return l[0].focus(); }
    return self.clients.openWindow('./?loai=' + encodeURIComponent(x.loai || '') + '&don=' + encodeURIComponent(x.id || ''));
  }));
});
