// Only the public survey shell. Never cache imported or generated files.
const key='nan-gps-survey-v2';
const url=file=>new URL(file,self.registration.scope).href;
const assets=['index.html','plan.js','engine.js','survey.js'].map(url);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(key);
  await c.addAll(assets.map(u=>new Request(u,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('nan-gps-survey-')&&k!==key)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const u=req.url===self.registration.scope?assets[0]:req.url;
  if(assets.includes(u))e.respondWith(caches.open(key).then(async c=>(await c.match(u))||fetch(req)));
});
