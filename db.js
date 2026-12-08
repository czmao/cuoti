// 数据层：界面只通过这里读写数据。结构说明见 DATA.md
const SCHEMA=3;
const RAW=['photos','questions','attempts'];   // 原始事实：AI 永远不写 questions 和 photos
const DERIVED=['analyses','practices','taxonomy'];        // 分析结果：可删除、可重做
const STORES=[...RAW,...DERIVED];
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);

// 第一版数据 → 版本 2 结构
function fromV1(old){
  const out={mistakes:[],images:[],practices:[],attempts:[]},now=new Date().toISOString();
  const code=name=>Object.keys(SUBJECTS).find(k=>SUBJECTS[k].name===name)||'math';
  for(const m of old?.mistakes||[]){
    const {id,subject,q,mine,right,img,point,...legacy}=m;
    const imageId=img?uid():null;
    if(img)out.images.push({id:imageId,data:img});
    out.mistakes.push({id:String(id||uid()),subject:code(subject),question:q||'',wrongAnswer:mine||'',correctAnswer:right||'',imageId,
      tags:point?[point]:[],source:'manual',createdAt:now,updatedAt:now,deletedAt:null,legacy});
  }
  const p=old?.practice;
  if(p?.items)out.practices.push({id:uid(),subject:code(p.subject),createdAt:now,model:'',mistakeIds:[],items:p.items.map(x=>({id:uid(),question:x.q||'',answer:x.right||''}))});
  return out;
}
// 版本 2 结构 → 版本 3（原题与分析分开）
function fromV2(d){
  const now=new Date().toISOString();
  return {
    photos:(d.images||[]).map(i=>({id:i.id,data:i.data,createdAt:now})),
    questions:(d.mistakes||[]).map(m=>({id:m.id,photoId:m.imageId||null,text:m.question||'',studentAnswer:m.wrongAnswer||'',source:m.source||'manual',createdAt:m.createdAt||now,deletedAt:m.deletedAt||null,history:[],legacy:m.legacy})),
    analyses:(d.mistakes||[]).map(m=>({id:m.id,subject:m.subject,point:m.tags?.[0]||'',correctAnswer:m.correctAnswer||'',by:'user',model:'',updatedAt:m.updatedAt||now})),
    practices:d.practices||[],attempts:d.attempts||[]
  };
}

// 以后改结构：SCHEMA 加 1，在这里追加一步，不要改已有步骤
const MIGRATIONS={
  2(db,tx){
    for(const name of ['mistakes','images','practices','attempts'])db.createObjectStore(name,{keyPath:'id'});
    if(db.objectStoreNames.contains('s')){
      const r=tx.objectStore('s').get('state');
      r.onsuccess=()=>{const d=fromV1(r.result);for(const n in d)d[n].forEach(x=>tx.objectStore(n).put(x))};
    }
  },
  3(db,tx){ // 旧表保留不删，作为后备
    for(const name of ['photos','questions','analyses','taxonomy'])db.createObjectStore(name,{keyPath:'id'});
    // 先发一个空请求，保证上一步写入完成后再读
    tx.objectStore('mistakes').count().onsuccess=()=>{
      const old={};
      tx.objectStore('images').getAll().onsuccess=e=>{old.images=e.target.result};
      tx.objectStore('mistakes').getAll().onsuccess=e=>{old.mistakes=e.target.result;
        const d=fromV2(old);for(const n of ['photos','questions','analyses'])d[n].forEach(x=>tx.objectStore(n).put(x))};
    };
  }
};

let conn;
const done=tx=>new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=tx.onabort=()=>no(new Error('保存失败，请检查存储空间'))});
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const DB={
  open(){return new Promise((ok,no)=>{const r=indexedDB.open('cuoti',SCHEMA);
    r.onupgradeneeded=e=>{for(let v=e.oldVersion+1;v<=SCHEMA;v++)MIGRATIONS[v]?.(r.result,r.transaction)};
    r.onsuccess=()=>{conn=r.result;conn.onversionchange=()=>conn.close();ok()};r.onerror=()=>no(r.error)})},
  get(store,id){return req(conn.transaction(store).objectStore(store).get(id))},
  all(store){return req(conn.transaction(store).objectStore(store).getAll())},
  keys(store){return req(conn.transaction(store).objectStore(store).getAllKeys())},
  // 一次写入多张表，要么全成功要么全不写。照片只能新增，不能覆盖
  put(changes){const names=Object.keys(changes),tx=conn.transaction(names,'readwrite');
    for(const n of names)changes[n].forEach(x=>tx.objectStore(n)[n==='photos'?'add':'put'](x));return done(tx)},
  // 备份：一行一条记录，照片多了也不会拼成一个超大字符串
  async dump(){const parts=[JSON.stringify({app:'cuoti',schemaVersion:SCHEMA,exportedAt:new Date().toISOString()})+'\n'];
    for(const store of STORES)for(const id of await DB.keys(store))parts.push(new Blob([JSON.stringify({store,value:await DB.get(store,id)})+'\n']));
    return new Blob(parts,{type:'application/json'})},
  async restore(file){
    const bad=()=>new Error('这不是有效的备份文件');
    const data=Object.fromEntries(STORES.map(n=>[n,[]]));
    let head=null,rest='';
    const take=line=>{if(!line.trim())return;let o;try{o=JSON.parse(line)}catch(e){throw bad()}
      if(!head){head=o;if(o.schemaVersion>SCHEMA)throw new Error('备份来自更新的版本，请先联网更新应用');return}
      if(!data[o.store]||!o.value?.id)throw bad();data[o.store].push(o.value)};
    const reader=file.stream().pipeThrough(new TextDecoderStream()).getReader();
    for(;;){const {value,done:end}=await reader.read();if(end)break;const lines=(rest+value).split('\n');rest=lines.pop();lines.forEach(take)}
    take(rest);
    if(head&&Array.isArray(head.mistakes))Object.assign(data,fromV2(head.schemaVersion?head:fromV1(head))); // 旧版备份
    else if(head?.app!=='cuoti')throw bad();
    for(const n of STORES)data[n]=data[n].map(x=>({...x,id:String(x.id).replace(/[^\w-]/g,'')}));
    data.photos=data.photos.filter(x=>String(x.data).startsWith('data:image/'));
    const tx=conn.transaction(STORES,'readwrite');
    for(const n of STORES){const s=tx.objectStore(n);s.clear();data[n].forEach(x=>s.put(x))}
    await done(tx)}
};
