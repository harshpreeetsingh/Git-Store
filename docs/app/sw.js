const cacheName='gitstore-catalog-1.00.02-auth1'
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','icon.png','small.png','manifest.webmanifest']))))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(!url.href.startsWith(self.registration.scope)||e.request.method!=='GET')return
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request.mode==='navigate'?'./':e.request)))
})

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys()){
  if(name.startsWith('gitstore-catalog-') && name!==cacheName)await caches.delete(name)
 }
 await self.clients.claim()
})()))
