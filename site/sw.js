const prefix='guseul45-'+self.registration.scope+'-';
const version=prefix+'1.0';
const files=['./','./index.html','./style.css','./app.js','./draws.js','./engine.js','./machine.js','./globe.webp','./app.webmanifest','./apple.png','./icon-192.png','./icon-512.png'];
const urls=files.map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||!urls.includes(req.url))return;
 e.respondWith((async()=>{
  const c=await caches.open(version);
  const saved=await c.match(req);
  if(req.url.endsWith('/draws.js')){
   try{
    const reply=await fetch(req,{cache:'no-store',signal:AbortSignal.timeout(2500)});
    if(reply.ok&&(await reply.clone().text()).startsWith('window.DRAWS=')){
     await c.put(req,reply.clone());return reply;
    }
   }catch{}
  }
  return saved||fetch(req);
 })());
});
