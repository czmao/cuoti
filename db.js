// 数据层：界面只通过这里读写数据。结构说明见 DATA.md
const SCHEMA=8;
const BACKUP_SCHEMA=7;
const RAW=['questions','attempts'];
const DERIVED=['analyses','practices','taxonomy'];        // 分析结果：可删除、可重做
const STORES=[...RAW,...DERIVED,'rewards'];
const OWNER_ACCOUNT='admin';
const accountSettingKey=name=>'cuoti.account.'+OWNER_ACCOUNT+'.'+name;
const taxonomyKey=subject=>OWNER_ACCOUNT+':'+subject;
const LEGACY_AVATARS=['🐱','🐶','🐼','🦊','🐰','🦉','🌻'];
const DEFAULT_PROFILE={id:OWNER_ACCOUNT,nickname:'admin',avatar:'cat'};
const MAX_AVATAR_DATA_LENGTH=64*1024;
const isAvatarImage=value=>typeof value==='string'&&value.length<=MAX_AVATAR_DATA_LENGTH&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(value);
function avatarFrameFrom(value){
  if(!value||typeof value!=='object')return null;
  const {x,y,width,height}=value;
  if(![x,y,width,height].every(Number.isFinite)||x<0||y<0||width<1e-6||height<1e-6||
    x+width>1+1e-8||y+height>1+1e-8)return null;
  return {x,y,width,height};
}
const MAX_QUESTION_DIAGRAMS=4;
const MAX_DIAGRAM_DATA_LENGTH=128*1024;
const isQuestionDiagram=value=>typeof value==='string'&&value.length<=MAX_DIAGRAM_DATA_LENGTH&&/^data:image\/(?:png;base64,iVBORw0KGgo|webp;base64,UklGR|jpeg;base64,\/9j\/)[A-Za-z0-9+/]*={0,2}$/.test(value);
const DEFAULT_REWARD={id:'fish',period:0,spent:0,affection:0,settlementBonus:0};
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);

function migrateAccountSetting(name,legacyKey){
  if(OWNER_ACCOUNT!=='admin')return;
  const value=localStorage.getItem(legacyKey);
  if(value===null)return;
  const key=accountSettingKey(name);
  if(localStorage.getItem(key)===null)localStorage.setItem(key,value);
  localStorage.removeItem(legacyKey);
}

function forOwner(store,row){
  if(!row)return row;
  if(store==='profiles'){
    if(row.id!==OWNER_ACCOUNT)throw new Error('当前只支持主帐号 admin');
    const nickname=String(row.nickname??'').trim();
    if(!nickname||nickname.length>24)throw new Error('昵称须为 1 至 24 个字符');
    const avatar=row.avatar==='🙂'?DEFAULT_PROFILE.avatar:row.avatar;
    if(avatar!==DEFAULT_PROFILE.avatar&&!LEGACY_AVATARS.includes(avatar)&&!isAvatarImage(avatar))throw new Error('头像图片无效');
    const avatarFrame=isAvatarImage(avatar)?avatarFrameFrom(row.avatarFrame):null;
    return {id:OWNER_ACCOUNT,nickname,avatar,...(avatarFrame?{avatarFrame}:{}),...(row.updatedAt?{updatedAt:row.updatedAt}:{})};
  }
  if(row.accountId!=null&&row.accountId!==OWNER_ACCOUNT)throw new Error('记录不属于主帐号 admin');
  if(store==='taxonomy'){
    const subject=row.subject??row.id;
    if(!Object.hasOwn(SUBJECTS,subject))throw new Error('分类的科目无效');
    return {...row,id:taxonomyKey(subject),subject,accountId:OWNER_ACCOUNT};
  }
  if(store==='questions'&&row.diagrams!==undefined){
    const {diagrams,...question}=row;
    const images=Array.isArray(diagrams)&&!row.deletedAt?diagrams.filter(isQuestionDiagram).slice(0,MAX_QUESTION_DIAGRAMS):[];
    return {...question,...(images.length?{diagrams:images}:{}),accountId:OWNER_ACCOUNT};
  }
  if(store==='rewards'){
    const reward={...DEFAULT_REWARD,...row};
    if(reward.id!=='fish'||[reward.period,reward.spent,reward.affection,reward.settlementBonus].some(n=>!Number.isSafeInteger(n)||n<0))throw new Error('小鱼干记录无效');
    return {...reward,accountId:OWNER_ACCOUNT};
  }
  return {...row,accountId:OWNER_ACCOUNT};
}

function fishBalance(attempts,reward){
  let balance=reward.settlementBonus??0;
  for(const a of attempts){
    if(!a.deletedAt&&a.practiceId&&a.itemId&&(a.fishPeriod??0)===reward.period&&typeof a.correct==='boolean')balance+=a.correct?1:-1;
  }
  return balance-reward.spent;
}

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
  },
  5(db){
    db.createObjectStore('profiles',{keyPath:'id'}).add(DEFAULT_PROFILE);
  },
  6(db){
    db.createObjectStore('rewards',{keyPath:'id'});
  },
  8(db,tx){
    const store=tx.objectStore('taxonomy'),request=store.getAll();
    request.onsuccess=()=>{
      for(const row of request.result){
        const scoped=forOwner('taxonomy',row);
        if(row.id===scoped.id)continue;
        store.put(scoped);
        store.delete(row.id);
      }
    };
  }
};

let conn;
const done=tx=>new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=tx.onabort=()=>no(new Error('保存失败，请检查存储空间'))});
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function finishWrite(tx,changed){
  if(tx.db.name==='cuoti')tx.addEventListener('complete',()=>{if(changed())DB.onChange?.()},{once:true});
  return done(tx);
}

// 在同一事务中检查余额并写回，防止快速投喂或多个标签页重复扣鱼。
function updateFishReward(change){
  const tx=conn.transaction(['attempts','rewards'],'readwrite'),rewards=tx.objectStore('rewards');
  let updated=false;
  const request=rewards.get('fish');
  request.onsuccess=()=>{
    const reward={...DEFAULT_REWARD,...request.result};
    const attempts=tx.objectStore('attempts').getAll();
    attempts.onsuccess=()=>{
      const next=change(fishBalance(attempts.result,reward),reward);
      if(!next)return;
      rewards.put(forOwner('rewards',next));
      updated=true;
    };
  };
  return finishWrite(tx,()=>updated).then(()=>updated)
}

function promotedMistakeIds(mistakes,pending,attempts){
  const newWrong=pending.filter(a=>!a.correct);
  const wrong=attempts.filter(a=>a.practiceId&&a.itemId&&a.correct===false);
  if(!newWrong.length||wrong.length<2)return [];
  return mistakes.filter(m=>m.level!=='high'&&newWrong.some(a=>answerAppliesToQuestion(a,m))&&
    wrong.filter(a=>answerAppliesToQuestion(a,m)).length>=2).map(m=>m.id);
}

function rememberAnsweredPracticeItem(store,attempt){
  const request=store.get(attempt.practiceId);
  request.onsuccess=()=>{
    const practice=request.result;
    if(practice?.subject!==attempt.subject||!practice.items?.some(item=>item.id===attempt.itemId&&!item.answeredOnce))return;
    store.put({...practice,items:practice.items.map(item=>item.id===attempt.itemId?{...item,answeredOnce:true}:item)});
  };
}

function backupRowTime(row){
  return Math.max(...[row.createdAt,row.updatedAt,row.deletedAt].map(value=>Date.parse(value)||0));
}

function mergeBackupRow(store,current,incoming){
  if(!current||!incoming)return current??incoming;
  const newer=backupRowTime(current)>backupRowTime(incoming)?current:incoming;
  const older=newer===current?incoming:current;
  if(store==='profiles'){
    const isDefault=row=>!row.updatedAt&&row.nickname===DEFAULT_PROFILE.nickname&&row.avatar===DEFAULT_PROFILE.avatar;
    if(isDefault(newer)&&!isDefault(older))return older;
    if(newer.avatar===older.avatar&&!newer.avatarFrame&&older.avatarFrame)return {...newer,avatarFrame:older.avatarFrame};
    return newer;
  }
  if(store==='rewards'){
    const recent=current.period>incoming.period?current:incoming;
    const fields=current.period===incoming.period?{
      spent:Math.max(current.spent,incoming.spent),settlementBonus:Math.max(current.settlementBonus,incoming.settlementBonus)
    }:{};
    return {...recent,...fields,affection:Math.max(current.affection,incoming.affection)};
  }
  if(store==='taxonomy')return {...older,...newer,alias:{...older.alias,...newer.alias},category:{...older.category,...newer.category}};
  if(store==='analyses')return {...older,...newer,...((older.passedOnce||newer.passedOnce)?{passedOnce:true}:{})};
  if(store==='practiceItems')return {...older,...newer,...((older.answeredOnce||newer.answeredOnce)?{answeredOnce:true}:{})};
  if(store==='practices')return {...older,...newer,items:mergeBackupRows('practiceItems',current.items??[],incoming.items??[])};
  return newer;
}

function mergeBackupRows(store,current,incoming){
  const merged=new Map(current.map(row=>[row.id,row]));
  for(const row of incoming)merged.set(row.id,mergeBackupRow(store,merged.get(row.id),row));
  return [...merged.values()];
}

async function readBackup(file){
  const bad=()=>new Error('这不是有效的备份文件');
  const data=Object.fromEntries(STORES.map(name=>[name,[]]));
  let head=null,rest='';
  const take=line=>{
    if(!line.trim())return;
    let record;
    try{record=JSON.parse(line)}catch{throw bad()}
    if(!record||typeof record!=='object'||Array.isArray(record))throw bad();
    if(!head){head=record;if(head.schemaVersion>BACKUP_SCHEMA)throw new Error('备份来自更新的版本，请先联网更新应用');return}
    if(record.store==='photos'&&(head.schemaVersion??0)<4)return;
    if(!STORES.includes(record.store)||!record.value?.id)throw bad();
    data[record.store].push(record.value);
  };
  const reader=file.stream().pipeThrough(new TextDecoderStream()).getReader();
  try{
    for(;;){
      const {value,done:end}=await reader.read();
      if(end)break;
      const lines=(rest+value).split('\n');rest=lines.pop();lines.forEach(take);
    }
    take(rest);
  }finally{await reader.cancel()}
  if(head&&Array.isArray(head.mistakes)){
    const legacy=fromV2(head.schemaVersion?head:fromV1(head));
    for(const name of STORES)if(legacy[name])data[name]=legacy[name];
  }else if(head?.app!=='cuoti')throw bad();
  for(const name of STORES)data[name]=data[name].map(row=>{
    const id=String(row.id).replace(/[^\w-]/g,'');
    if(!id)throw bad();
    return forOwner(name,{...row,id});
  });
  return {data,profile:forOwner('profiles',head.profile)};
}

const DB={
  open(name='cuoti'){return new Promise((ok,no)=>{const r=indexedDB.open(name,SCHEMA);
    r.onupgradeneeded=e=>{
      if(!e.oldVersion){
        for(const name of STORES)r.result.createObjectStore(name,{keyPath:'id'});
        MIGRATIONS[5](r.result);
        return;
      }
      // 旧版本的照片表留在原设备，应用和备份只使用 STORES 中的表。
      for(let v=e.oldVersion+1;v<=SCHEMA;v++)MIGRATIONS[v]?.(r.result,r.transaction);
    };
    r.onsuccess=()=>{
      conn=r.result;conn.onversionchange=()=>conn.close();
      if(name!=='cuoti')window.addEventListener('pagehide',event=>{
        if(!event.persisted){conn.close();indexedDB.deleteDatabase(name)}
      });
      ok();
    };r.onerror=()=>no(r.error)})},
  async get(store,id){return forOwner(store,await req(conn.transaction(store).objectStore(store).get(id)))},
  async all(store){return (await req(conn.transaction(store).objectStore(store).getAll())).map(row=>forOwner(store,row))},
  async practiceResults(){
    const tx=conn.transaction(['attempts','rewards']);
    const [attempts,saved]=await Promise.all([req(tx.objectStore('attempts').getAll()),req(tx.objectStore('rewards').get('fish'))]);
    const reward={...DEFAULT_REWARD,...saved};
    return {attempts:attempts.filter(row=>!row.deletedAt).map(row=>forOwner('attempts',row)),balance:fishBalance(attempts,reward),affection:reward.affection};
  },
  recordPracticeAttempt(attempt){
    const row=forOwner('attempts',attempt);
    const tx=conn.transaction(['attempts','rewards','practices'],'readwrite'),store=tx.objectStore('attempts');
    let delta=0,changed=false;
    const previous=store.get(row.id);
    previous.onsuccess=()=>{
      const prior=previous.result?.deletedAt?null:previous.result;
      if(prior?.correct===row.correct)return;
      const reward=tx.objectStore('rewards').get('fish');
      reward.onsuccess=()=>{
        const period=reward.result?.period??0,fishPeriod=prior?(prior.fishPeriod??0):period;
        const settledCorrect=prior?.pendingSettlement?prior.settledCorrect:prior?.correct;
        const next={...(prior??row),correct:row.correct,fishPeriod,pendingSettlement:row.correct!==settledCorrect,updatedAt:new Date().toISOString()};
        if(next.pendingSettlement&&typeof settledCorrect==='boolean')next.settledCorrect=settledCorrect;
        else delete next.settledCorrect;
        store.put(next);
        changed=true;
        rememberAnsweredPracticeItem(tx.objectStore('practices'),row);
        const previousFish=prior?(prior.correct?1:-1):0;
        if(fishPeriod===period)delta=(row.correct?1:-1)-previousFish;
      };
    };
    return finishWrite(tx,()=>changed).then(()=>delta)
  },
  settlePractice(subject){
    const tx=conn.transaction(['attempts','analyses','questions','taxonomy','rewards'],'readwrite');
    const store=tx.objectStore('attempts'),analysisStore=tx.objectStore('analyses'),rewards=tx.objectStore('rewards');
    const request=store.getAll(),result={settled:0,bonus:0};
    request.onsuccess=()=>{
      const rows=request.result.filter(row=>row.subject===subject&&!row.deletedAt);
      const pending=rows.filter(row=>row.pendingSettlement&&row.practiceId&&row.itemId&&typeof row.correct==='boolean');
      if(!pending.length)return;
      const questions=tx.objectStore('questions').getAll(),analyses=analysisStore.getAll();
      const taxonomy=tx.objectStore('taxonomy').get(taxonomyKey(subject)),reward=rewards.get('fish');
      reward.onsuccess=()=>{
        const byId=new Map(analyses.result.map(row=>[row.id,row]));
        const alias=taxonomy.result?.alias??{},pointName=point=>alias[point]||point;
        const normalize=row=>({...row,point:pointName(row.point)});
        const mistakes=questions.result.filter(q=>!q.deletedAt&&(byId.get(q.id)?.subject||'math')===subject)
          .map(q=>({id:q.id,subject,createdAt:q.createdAt,point:pointName(byId.get(q.id)?.point),level:mistakeLevel(byId.get(q.id)?.level)}));
        const pendingIds=new Set(pending.map(row=>row.id)),now=new Date().toISOString();
        const updated=rows.map(row=>{
          if(!pendingIds.has(row.id))return row;
          const next={...row,pendingSettlement:false,updatedAt:now};
          delete next.settledCorrect;
          return next;
        });
        const promoted=new Set(promotedMistakeIds(mistakes,pending.map(normalize),updated.map(normalize)));
        const before=practiceProgress(subject,mistakes,rows.map(normalize)).byQuestion;
        const after=practiceProgress(subject,mistakes.map(m=>promoted.has(m.id)?{...m,level:'high'}:m),updated.map(normalize)).byQuestion;
        for(const m of mistakes){
          const analysis=byId.get(m.id);
          const wasPassed=before.get(m.id).mastered,passed=after.get(m.id).mastered;
          const firstPass=!analysis?.passedOnce&&(wasPassed||passed);
          if(firstPass&&passed&&!wasPassed)result.bonus++;
          if(firstPass||promoted.has(m.id))analysisStore.put(forOwner('analyses',{
            ...analysis,id:m.id,subject,level:promoted.has(m.id)?'high':m.level,
            ...(firstPass?{passedOnce:true}:{}),updatedAt:now
          }));
        }
        for(const row of updated)if(pendingIds.has(row.id))store.put(row);
        if(result.bonus){
          const current={...DEFAULT_REWARD,...reward.result};
          rewards.put(forOwner('rewards',{...current,settlementBonus:current.settlementBonus+result.bonus}));
        }
        result.settled=pending.length;
      };
    };
    return finishWrite(tx,()=>result.settled>0).then(()=>result);
  },
  clearNegativeFish(){
    // 清零只开启新的结算期，保留好感度和历史作答。
    return updateFishReward((balance,reward)=>balance<0?{...reward,period:reward.period+1,spent:0,settlementBonus:0}:null)
  },
  feedCat(){
    return updateFishReward((balance,reward)=>balance>0?{...reward,spent:reward.spent+1,affection:reward.affection+5}:null)
  },
  deletePracticeError(id){
    const tx=conn.transaction(['attempts','practices'],'readwrite'),store=tx.objectStore('attempts'),request=store.get(id);
    let changed=false;
    request.onsuccess=()=>{
      const row=request.result;
      if(row?.practiceId&&row.itemId&&row.correct===false){
        rememberAnsweredPracticeItem(tx.objectStore('practices'),row);
        store.put(forOwner('attempts',{id,subject:row.subject,deletedAt:new Date().toISOString()}));
        changed=true;
      }
    };
    return finishWrite(tx,()=>changed)
  },
  savePracticeDetails(id,patches){
    const tx=conn.transaction('practices','readwrite'),store=tx.objectStore('practices');
    const byId=new Map(patches.map(p=>[p.id,p])),request=store.get(id),updatedAt=new Date().toISOString();
    let changed=false;
    request.onsuccess=()=>{
      const practice=request.result;
      if(!practice?.items.some(item=>byId.has(item.id)))return;
      store.put({...practice,items:practice.items.map(item=>byId.has(item.id)?{...item,...byId.get(item.id),updatedAt}:item)});
      changed=true;
    };
    return finishWrite(tx,()=>changed)
  },
  // 一次写入多张表，要么全成功要么全不写
  put(changes){const names=Object.keys(changes);
    if(names.some(n=>n!=='profiles'&&!STORES.includes(n)))throw new Error('不能写入已停用的数据表');
    const rows=names.map(name=>changes[name].map(row=>forOwner(name,row)));
    const tx=conn.transaction(names,'readwrite');
    names.forEach((name,i)=>{
      const store=tx.objectStore(name);
      for(const row of rows[i]){
        if(name==='analyses'){
          const prior=store.get(row.id);
          prior.onsuccess=()=>store.put({...prior.result,...row});
        }else store.put(row);
      }
    });
    return finishWrite(tx,()=>rows.some(list=>list.length))
  },
  // 在同一事务中读取原题、分析和练习，避免备份混入不同时间的记录。
  async dump(existing){
    const remote=existing?await readBackup(existing):null;
    const tx=conn.transaction([...STORES,'profiles']);
    const [profile,...rows]=await Promise.all([req(tx.objectStore('profiles').get(OWNER_ACCOUNT)),...STORES.map(store=>req(tx.objectStore(store).getAll()))]);
    const mergedProfile=mergeBackupRow('profiles',remote?.profile,forOwner('profiles',profile));
    const parts=[JSON.stringify({app:'cuoti',schemaVersion:BACKUP_SCHEMA,exportedAt:new Date().toISOString(),profile:mergedProfile})+'\n'];
    STORES.forEach((store,i)=>{
      const local=rows[i].map(row=>forOwner(store,row));
      for(const row of mergeBackupRows(store,remote?.data[store]??[],local)){
        const value=forOwner(store,row);
        // 保留旧版可恢复的分类格式，本地取回后再使用帐号主键。
        if(store==='taxonomy'){
          value.id=value.subject;
          delete value.subject;
        }
        parts.push(JSON.stringify({store,value})+'\n');
      }
    });
    return new Blob(parts,{type:'application/json'})},
  async restore(file){
    const {data,profile}=await readBackup(file);
    const tx=conn.transaction([...STORES,'profiles'],'readwrite');
    for(const [name,rows] of Object.entries({...data,profiles:profile?[profile]:[]})){
      const store=tx.objectStore(name);
      for(const row of mergeBackupRows(name,[],rows)){
        const request=store.get(row.id);
        request.onsuccess=()=>{
          const current=forOwner(name,request.result),merged=mergeBackupRow(name,current,row);
          if(merged!==current)store.put(merged);
        };
      }
    }
    await done(tx)
  }
};
