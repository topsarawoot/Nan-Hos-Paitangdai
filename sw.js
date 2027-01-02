// ใช้งานต่อได้เมื่อเน็ตหลุด หลังเปิดครั้งแรกสำเร็จ
// map.json ดึงของใหม่ก่อนเสมอ (ทางปิดหรือลิฟต์เสียต้องเห็นทันที) เน็ตไม่มีค่อยใช้ที่เก็บไว้
// เปลี่ยน VERSION ทุกครั้งที่แก้โค้ดหรือรูป
const VERSION = 'nav-10.1.2';
const FILES = ['./', 'index.html', 'map.json', 'plans.json', 'manifest.json', 'js/map2d.js', 'js/map2d.css', 'js/route.js', 'js/sense.js', 'vendor/turf-boolean-point-in-polygon.js', 'js/walk.js', 'js/guidance.js', 'js/locate.js', 'js/locate.worker.js', 'js/scene.js', 'vendor/jsQR.js', 'js/moves.js', 'js/app.js', 'js/glass.js', 'js/lang.js', 'js/find.js', 'js/campus.js', 'js/gps.js', 'js/desk.js', 'js/floors.js', 'js/words.js', 'js/landmarks.js', 'js/tour.js', 'js/tour.css', 'vendor/three.min.js', 'vendor/qrcode.js', 'icons/icon-192.png', 'icons/logo.png', 'icons/mark.png', 'icons/splash-mark.webp', 'icons/splash-road.webp', 'icons/splash-name.webp', 'icons/game.webp', 'js/game/game.css', ...['levels', 'sound', 'cloud', 'glb', 'chibi', 'nature', 'rooms', 'plaza', 'atlas', 'world', 'game'].map(f => `js/game/${f}.js`), ...Array.from({ length: 18 }, (_, i) => `icons/chibi/${String(i + 1).padStart(2, '0')}.webp`),
  ...['plex-thai-600', 'plex-thai-700', 'plex-latin-600', 'plex-latin-700', 'looped-thai-400', 'looped-thai-600', 'looped-latin-400', 'looped-latin-600', 'mali-thai-600', 'mali-thai-700', 'mali-latin-600', 'mali-latin-700'].map(f => `fonts/${f}.woff2`)];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSION); await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); // ข้ามแคชของเบราว์เซอร์ ไม่ให้ได้ไฟล์เก่าปน
 
  const map = await (await c.match('map.json')).json(); // เก็บรูปจุดสังเกตที่ระบุในแผนที่ด้วย
  if (map.draft) {
    await c.add(new Request('walk.geojson', { cache: 'reload' }));
    // Optional on older draft sites. Its absence must not block installation.
    await c.add(new Request('looks.json', { cache: 'reload' })).catch(() => {});
  }
  await Promise.allSettled(map.nodes.filter(n => n.checkpoint_img).map(n => c.add(n.checkpoint_img)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));

async function freshFirst(req, key) {
  const c = await caches.open(VERSION), stop = new AbortController(), t = setTimeout(() => stop.abort(), 3000);
  try { const r = await fetch(req, { signal: stop.signal, cache: 'no-cache' }); if (r.ok) await c.put(key, r.clone()); return r; }
  catch { return (await c.match(key)) || Response.error(); } finally { clearTimeout(t); }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/lab/')) return; // หน้าทดลองดึงจากเน็ตเสมอ
  if (u.pathname.endsWith('/map.json')) return e.respondWith(freshFirst('map.json', 'map.json'));
  // โมเดลตัวละครในเกม (ราว 4 MB) เก็บเมื่อเข้าเกมครั้งแรก คนที่ใช้แค่นำทางไม่ต้องโหลด
  if (u.pathname.endsWith('.glb')) return e.respondWith((async () => { const c = await caches.open(VERSION), have = await c.match(e.request); if (have) return have; const r = await fetch(e.request); if (r.ok) await c.put(e.request, r.clone()); return r; })());
  // ทุกป้ายมี ?start= ต่างกัน แต่เป็นหน้าเดียวกัน จึงตอบด้วย index.html ที่เก็บไว้
  if (e.request.mode === 'navigate' && !/signs\.html$/.test(u.pathname)) return e.respondWith(caches.match('index.html').then(r => r || fetch(e.request)));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
