const CACHE='cuoti-v14',FILES=['./','index.html','subjects.js','db.js','avatar.js','camera.js','diagrams.js','backup.js','ai.js','dedup.js','path.js','pet.js','pet-feed.png','app.js','manifest.json','icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(Promise.all(['cuoti-v3','cuoti-v4','cuoti-v5','cuoti-v6','cuoti-v7','cuoti-v8','cuoti-v9','cuoti-v10','cuoti-v11','cuoti-v12','cuoti-v13'].map(name=>caches.delete(name)))));
// 有网时取最新版本，断网时用缓存；AI 请求不经过缓存
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{
    if(res.ok){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(r,copy)))}
    return res;
  }).catch(()=>caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true}))));
});
