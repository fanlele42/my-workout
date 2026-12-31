importScripts('./version.js','./media.js')
const prefix='strength:'+self.registration.scope+':'
const cacheName=prefix+self.workoutVersion
const files=['./','index.html','style.css','main.mjs','rest.mjs','version.js','updates.mjs','core.mjs','muscles.mjs','heat.mjs','menus.mjs','gestures.mjs','demo.mjs','media.js','credits.html','library.mjs','stats.mjs','manifest.webmanifest','icon192.png','icon512.png']
const animations=Object.values(self.exerciseMedia).map(id=>'media/'+id+'.webp')
async function install(){
 const cache=await caches.open(cacheName)
 await cache.addAll(files.map(f=>new Request(f,{cache:'reload'})))
 // 小批量下载，单张图失败也不阻止训练功能离线使用。
 for(let i=0;i<animations.length;i+=6){
  await Promise.allSettled(animations.slice(i,i+6).map(path=>cache.add(new Request(path,{cache:'reload'}))))
 }
}
self.oninstall=e=>e.waitUntil(install())
self.onactivate=e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
 await clients.claim()
})())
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
