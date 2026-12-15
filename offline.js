'use strict';
const cachePrefix='cosmic-oracle:'+self.registration.scope+':';
const cacheName=cachePrefix+'v4';
const paths=['./','./index.html','./style.css','./content.js','./stars.js','./audio.js','./app.js',
  './assets/NotoSansThai-Regular.ttf','./assets/nebula.webp'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(paths)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(cachePrefix)&&key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));
    return;
  }
  if(paths.some(path=>new URL(path,self.location.href).href===url.href)){
    event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
  }
});
