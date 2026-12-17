const CACHE_NAME = 'hattian-ride-v1';
const SHELL_FILES = [
  './',
  './index.html',
  './offline.html',
  './manifest.json',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/rtl.css',
  './css/customer.css',
  './css/driver.css',
  './css/admin.css',
  './js/app.js',
  './js/firebase-config.js',
  './js/i18n.js',
  './js/utils.js',
  './js/auth.js',
  './js/offline.js',
  './js/router.js',
  './js/customer/dashboard.js',
  './js/customer/booking.js',
  './js/customer/status.js',
  './js/customer/history.js',
  './js/customer/feedback.js',
  './js/driver/dashboard.js',
  './js/driver/requests.js',
  './js/driver/current.js',
  './js/driver/earnings.js',
  './js/driver/profile.js',
  './js/admin/overview.js',
  './js/admin/customers.js',
  './js/admin/drivers.js',
  './js/admin/bookings.js',
  './js/admin/fares.js',
  './js/admin/finance.js',
  './js/admin/settings.js',
  './js/admin/logs.js',
  './assets/images/logo.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.hostname.includes('googleapis.com') ||
      url.hostname.includes('gstatic.com') ||
      url.hostname.includes('firebaseio.com') ||
      url.hostname.includes('cloudfunctions.net')) {
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
        }
        return res;
      }).catch(() => {
        if (req.mode === 'navigate') return caches.match('./offline.html');
        return cached || new Response('Offline', { status: 503 });
      });
      return cached || fetchPromise;
    })
  );
});
