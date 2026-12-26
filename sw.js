const cacheName='voi-v001-offline-1'
const files=['./','game.js','lake.webp','notes.webp','pieces.webp','manifest.webmanifest','icon.png']
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 for(const path of files){
  const res=await fetch(path,{cache:'reload'})
  if(!res.ok||path!=='./'&&res.headers.get('content-type')?.includes('text/html'))throw Error(path)
  await cache.put(path,res)
 }
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin||e.request.method!=='GET')return
 const path=files.find(f=>new URL(f,self.registration.scope).pathname===url.pathname)
 if(path)e.respondWith(caches.open(cacheName).then(async c=>(await c.match(path))||fetch(e.request)))
}
