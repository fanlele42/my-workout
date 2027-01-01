importScripts('./version.js','./media.js')
const prefix='strength:'+self.registration.scope+':'
const cacheName=prefix+self.workoutVersion
const files=['./','index.html','style.css','main.mjs','rest.mjs','version.js','updates.mjs','core.mjs','muscles.mjs','heat.mjs','menus.mjs','gestures.mjs','demo.mjs','media.js','credits.html','library.mjs','stats.mjs','manifest.webmanifest','icon192.png','icon512.png']
const animations=Object.values(self.exerciseMedia).map(id=>'media/'+id+'.webp')
// Media paths are stable across app releases. Rename a WebP when replacing it.
async function cacheMedia(cache,paths,previous){
 let next=0
 async function run(){
  while(next<paths.length){
   const path=paths[next++]
   try{
    const saved=await previous?.match(path,{ignoreSearch:true})
    if(saved)await cache.put(path,saved)
    else if(!previous){
     const controller=new AbortController()
     const timeout=setTimeout(()=>controller.abort(),10000)
     try{await cache.add(new Request(path,{signal:controller.signal}))}
     finally{clearTimeout(timeout)}
    }
   }catch{/* Optional media is retried on demand. */}
  }
 }
 await Promise.all(Array.from({length:6},run))
}
async function install(){
 const cache=await caches.open(cacheName)
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),45000)
 try{await cache.addAll(files.map(f=>new Request(f,{cache:'reload',signal:controller.signal})))}
 finally{clearTimeout(timeout)}
 const prior=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==cacheName).at(-1)
 if(prior)await cacheMedia(cache,animations,await caches.open(prior))
}
self.oninstall=e=>e.waitUntil(install())
self.onactivate=e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
 await clients.claim()
})())
let pending,again=false
async function fillMissing(){
 const cache=await caches.open(cacheName)
 const saved=new Set((await cache.keys()).map(r=>r.url))
 await cacheMedia(cache,animations.filter(path=>!saved.has(new URL(path,self.registration.scope).href)))
}
self.addEventListener('message',e=>{
 if(e.data==='CACHE_MEDIA'){
  if(pending)again=true
  else pending=(async()=>{
   do{again=false;await fillMissing()}while(again)
  })().finally(()=>{pending=null})
  e.waitUntil(pending)
 }
})

self.onfetch=e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const saved=await cache.match(e.request,{ignoreSearch:true})
  if(saved)return saved
  const response=await fetch(e.request)
  if(response.ok&&animations.includes(e.request.url.slice(self.registration.scope.length))){
   await cache.put(e.request,response.clone()).catch(()=>{})
  }
  return response
 })())
}

self.onmessage=e=>{
 if(e.data==='VERSION')e.ports[0]?.postMessage(self.workoutVersion)
 if(e.data==='ACTIVATE')e.waitUntil(self.skipWaiting())
}
