self.addEventListener('push', (event) => {
  let payload;
  try { payload = event.data?.json(); } catch { return; }
  if (!payload?.notification?.title) return;
  const card = payload.data?.card_id;
  const path = typeof card === 'string' && /^\d+$/.test(card) ? '/board?card=' + card : '/login';
  event.waitUntil(self.registration.showNotification(payload.notification.title, {
    body: payload.notification.body, data: { path }, icon: '/assets/brand/td-logo.png',
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data.path));
});
