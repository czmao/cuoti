const CACHE='cuoti-v72',FILES=['./','index.html','subjects.js?v=69','db.js?v=72','avatar.js?v=71','camera.js','diagrams.js','backup.js?v=72','ai.js?v=69','dedup.js?v=62','path.js?v=50','pet.js?v=66','pet-feed.png','challenge-cat.png?v=3','subject-cat.png','app.js?v=72','manifest.json','icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(Promise.all(['cuoti-v3','cuoti-v4','cuoti-v5','cuoti-v6','cuoti-v7','cuoti-v8','cuoti-v9','cuoti-v10','cuoti-v11','cuoti-v12','cuoti-v13','cuoti-v14','cuoti-v15','cuoti-v16','cuoti-v17','cuoti-v18','cuoti-v19','cuoti-v20','cuoti-v21','cuoti-v22','cuoti-v23','cuoti-v24','cuoti-v25','cuoti-v26','cuoti-v27','cuoti-v28','cuoti-v29','cuoti-v30','cuoti-v31','cuoti-v32','cuoti-v33','cuoti-v34','cuoti-v35','cuoti-v36','cuoti-v37','cuoti-v38','cuoti-v39','cuoti-v40','cuoti-v41','cuoti-v42','cuoti-v43','cuoti-v44','cuoti-v45','cuoti-v46','cuoti-v47','cuoti-v48','cuoti-v49','cuoti-v50','cuoti-v51','cuoti-v52','cuoti-v53','cuoti-v54','cuoti-v55','cuoti-v56','cuoti-v57','cuoti-v58','cuoti-v59','cuoti-v60','cuoti-v61','cuoti-v62','cuoti-v63','cuoti-v64','cuoti-v65','cuoti-v66','cuoti-v67','cuoti-v68','cuoti-v69','cuoti-v70','cuoti-v71'].map(name=>caches.delete(name)))));
// 有网时取最新版本，断网时用缓存；AI 请求不经过缓存
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{
    if(res.ok){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(r,copy)))}
    return res;
  }).catch(()=>caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true}))));
});
