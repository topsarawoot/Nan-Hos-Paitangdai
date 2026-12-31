// Scope includes this field tool only. No private inputs, GPS requests or map files.
const key = 'nan-wayfinding-gps-pilot-v1';
const file = new URL('index.html', self.registration.scope).href;
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(key);
  await cache.add(new Request(file, {cache:'reload'}));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const u = new URL(event.request.url);
  u.search = '';
  if (event.request.method !== 'GET' || ![file, self.registration.scope].includes(u.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(key);
    return (await cache.match(file)) || fetch(file);
  })());
});
