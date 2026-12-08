const CACHE='cuoti-v3',FILES=['./','index.html','subjects.js','db.js','ai.js','dedup.js','path.js','app.js','manifest.json','icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
// 有网时取最新版本，断网时用缓存；AI 请求不经过缓存
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})))});
