self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Delícia Doces', {
    body: d.body || '',
    icon: '/public/logo-circular.png',
    badge: '/public/logo-circular.png',
    tag: d.tag,
    renotify: !!d.tag,
    data: { url: d.url || '/painel' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data?.url || '/painel';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const aberta = cs.find(c => c.url.includes('/painel'));
    return aberta ? aberta.focus() : self.clients.openWindow(url);
  }));
});