const CACHE='sparkquest-v14';
const FILES=['./','index.html','styles.css','app.js','exercises.js','story.js','scene.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('sparkquest-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Network first so updates arrive; cache when offline.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;})
    .catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
