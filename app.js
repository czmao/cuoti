// 界面层
const TABS={book:'错题本',practice:'练习',set:'设置'};
const PROVIDERS={
  [DEEPSEEK_BASE]:'DeepSeek',
  'https://dashscope.aliyuncs.com/compatible-mode/v1':'通义千问（阿里云百炼）',
  'https://api.moonshot.cn/v1':'Kimi',
  'https://open.bigmodel.cn/api/paas/v4':'智谱'
};
let draft=null,scanning=false,tab='book',profileReturn='book',subj='math',fishFeedback='',feedingCat=false,S={mistakes:[],practices:[],attempts:[],analyses:[],profile:DEFAULT_PROFILE,fish:0,affection:0};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cleanTags=values=>[...new Set((Array.isArray(values)?values:[]).filter(v=>typeof v==='string').map(v=>v.trim()).filter(v=>v&&v!=='星标'))];
const topicKey=(s,p)=>s+'\0'+p;
// 界面用的 mistakes 是“原题 + 分析”的临时组合，不单独存储
async function reload(){
  const [questions,analyses,practices,{attempts:rawAttempts,balance:fish,affection},taxonomy,profile]=await Promise.all([DB.all('questions'),DB.all('analyses'),DB.all('practices'),DB.practiceResults(),DB.all('taxonomy'),DB.get('profiles',OWNER_ACCOUNT)]);
  const tax=Object.fromEntries(taxonomy.map(t=>[t.id,t])),name=(s,p)=>tax[s]?.alias?.[p]||p;
  const attempts=rawAttempts.map(a=>({...a,point:name(a.subject,a.point)}));
  const by=new Map(analyses.map(a=>[a.id,a])),categories=new Map();
  const mistakes=questions.map(q=>{
    const a=by.get(q.id)||{},subject=a.subject||'math',point=name(subject,a.point)||'';
    if(!q.deletedAt&&point&&a.category&&!categories.has(topicKey(subject,point)))categories.set(topicKey(subject,point),a.category);
    return {id:q.id,subject,question:q.text,wrongAnswer:q.studentAnswer,correctAnswer:a.correctAnswer||'',point,tags:cleanTags(a.tags),level:mistakeLevel(a.level),starred:!!a.starred,createdAt:q.createdAt,deletedAt:q.deletedAt};
  });
  S={tax,analyses,practices,attempts,profile,categories,mistakes,fish,affection};
}
const analysis=(id,o)=>({id,subject:'math',point:'',correctAnswer:'',by:'user',model:'',...S.analyses.find(a=>a.id===id),...o,updatedAt:new Date().toISOString()});
const pointName=(s,p)=>S.tax[s]?.alias?.[p]||p;
const category=(s,p)=>S.tax[s]?.category?.[p]||S.categories.get(topicKey(s,p))||'';
const again=m=>({id:uid(),questionId:m.id,subject:m.subject,point:m.point,correct:false,createdAt:new Date().toISOString()});
const knownPoints=()=>Object.fromEntries(Object.keys(SUBJECTS).map(k=>[k,[...new Set(S.mistakes.filter(m=>m.subject===k&&!m.deletedAt&&m.point).map(m=>m.point))]]));
async function recognize(file){
  const src=URL.createObjectURL(file);
  let preview;
  try{preview=await shrink(src,2200)}finally{URL.revokeObjectURL(src)}
  const model=AI.config.model;
  const items=await AI.readPhoto(preview,knownPoints());
  for(const q of items){
    q.category=category(q.subject,pointName(q.subject,q.point))||q.category;
    q.tagText=cleanTags(q.tags).join('，');
  }
  let dedupFailed=false;
  try{await findDuplicates(items,S.mistakes)}catch{dedupFailed=true}
  draft={preview,items,model,dedupFailed};
}
const mine=()=>S.mistakes.filter(m=>m.subject===subj&&!m.deletedAt).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
const find=id=>S.mistakes.find(m=>m.id===id);
const latest=()=>S.practices.filter(p=>p.subject===subj).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).pop();
const practiceErrors=()=>S.attempts.filter(a=>a.subject===subj&&a.practiceId&&a.itemId&&a.correct===false)
  .sort((a,b)=>String(b.createdAt??'').localeCompare(String(a.createdAt??'')));
async function record(itemId,correct){
  const p=latest(),x=p?.items.find(x=>x.id===itemId);
  if(!x)throw new Error('这道练习题已不在当前练习中');
  const recorded=await DB.recordPracticeAttempt({id:p.id+'_'+x.id,practiceId:p.id,itemId,subject:p.subject,point:x.point,correct,createdAt:new Date().toISOString()});
  if(recorded)fishFeedback=correct?'答对啦，小鱼干 +1！':'小鱼干 −1，下题再试。';
  await reload()
}

async function feedCat(){
  if(feedingCat)return;
  feedingCat=true;
  const focused=document.activeElement===$('fishTreat');
  try{
    const fed=await DB.feedCat();
    await reload();
    if(tab!=='practice')return;
    fishFeedback=fed?'小猫吃到鱼干了，好感度 +5！':'小鱼干还不够。';
    render();
    if(focused&&!$('fishTreat').disabled)$('fishTreat').focus({preventScroll:true});
    if(fed){$('petTarget').closest('.pet-panel').scrollIntoView({block:'nearest'});playPetFeeding()}
  }catch(error){alert(error.message)}
  finally{feedingCat=false}
}

const picker=()=>`<div class="row subject-picker" aria-label="科目">${Object.entries(SUBJECTS).map(([k,v])=>`<button class="${k===subj?'p':''}" aria-pressed="${k===subj}" data-a="subj" data-v="${k}">${v.name}</button>`).join('')}</div>`;
const field=(id,label,v,readOnly=false)=>`<label>${label}<input id="${id}" value="${esc(v)}" ${readOnly?'readonly':''}></label>`;
const levels=value=>Object.entries(MISTAKE_LEVELS).map(([key,name])=>`<option value="${key}" ${key===mistakeLevel(value)?'selected':''}>${name}</option>`).join('');
const item=m=>`<div class="card"><div class="pre">${esc(m.question)}</div>
${m.tags.length?`<ul class="topic-tags" aria-label="题目标签">${m.tags.map(tag=>`<li>${esc(tag)}</li>`).join('')}</ul>`:''}
<details><summary>答案</summary><div class="pre">我的答案：${esc(m.wrongAnswer)}\n正确答案：${esc(m.correctAnswer)}</div></details>
<div class="row card-actions"><label class="row level-control">分级<select data-level="${esc(m.id)}">${levels(m.level)}</select></label><button class="star-button" aria-pressed="${m.starred}" data-a="star" data-v="${esc(m.id)}">${m.starred?'★ 已标星':'☆ 标星'}</button><button data-a="del" data-v="${esc(m.id)}">删除</button></div></div>`;

function mistakeGroups(mistakes){
  const progress=pointProgress(subj,S.mistakes,S.attempts),groups=new Map(),target=SUBJECTS[subj].mastered;
  for(const m of mistakes){
    const name=category(subj,m.point)||'待分类';
    if(!groups.has(name))groups.set(name,new Map());
    const topics=groups.get(name);
    if(!topics.has(m.point))topics.set(m.point,[]);
    topics.get(m.point).push(m);
  }
  return [...groups].sort(([a],[b])=>a.localeCompare(b,'zh')).map(([name,topics])=>`<section class="mistake-category"><h3>${esc(name)}</h3>${[...topics].map(([point,items])=>{
    const p=progress.get(point),status=p?.mastered?'已掌握':p?.practiced?`练习中 · 连对 ${p.streak}/${target}`:'待练习';
    return `<section class="mistake-group"><div class="row group-heading"><h4>${esc(point||'知识点待标注')}</h4><span class="sub ${p?.mastered?'mastered':''}">${status}</span></div>${items.sort(sortByLevel).map(item).join('')}</section>`;
  }).join('')}</section>`).join('');
}

function review(){return `<div class="review-layout"><aside class="card review-photo"><h3>识别出 ${draft.items.length} 道题</h3><div class="sub">核对题目后勾选要保存的错题。打勾判对的题默认不选。${draft.dedupFailed?'自动查重未完成，请检查是否有重复题。':''}</div><img class="q" src="${esc(draft.preview)}" alt="待核对的照片"></aside><section class="review-editor" aria-label="核对识别结果">`+
  draft.items.map((q,i)=>`<div class="card" data-n="${i}"><label class="row check-row"><input type="checkbox" data-k="keep" ${q.keep?'checked':''}> 收进错题本</label>${q.dupOf?`<div class="sub">⚠️ 疑似重复，保存时只记“又错了一次”。已有题目：${esc(find(q.dupOf)?.question)}</div><label class="row check-row"><input type="checkbox" data-k="isNew" ${q.isNew?'checked':''}> 不是同一道，按新题收</label>`:''}
  <label>科目<select data-k="subject"><option value="">其他科目（暂未开通）</option>${Object.entries(SUBJECTS).map(([k,v])=>`<option value="${k}" ${k===q.subject?'selected':''}>${v.name}</option>`).join('')}</select></label>
  <div class="review-fields"><label>大类<input data-k="category" value="${esc(q.category)}"></label><label>分级<select data-k="level">${levels(q.level)}</select></label></div>
  <div class="review-fields">${[['question','题目'],['wrongAnswer','我的答案'],['correctAnswer','正确答案（AI 给的要核对）']].map(([k,l])=>`<label class="${k==='question'?'full-width':''}">${l}<textarea data-k="${k}">${esc(q[k])}</textarea></label>`).join('')}
  <label>知识点<input data-k="point" value="${esc(q.point)}"></label><label>标签（用逗号分开）<input data-k="tagText" value="${esc(q.tagText)}"></label></div></div>`).join('')+
  '<div class="row review-actions"><button class="p" data-a="keepAll">保存勾选的题</button><button data-a="drop">放弃</button></div></section></div>'}

const views={
profile(){const p=S.profile;
  return `<section class="card profile-card"><div class="profile-heading"><span class="avatar avatar-large" id="profileAvatarPreview" aria-hidden="true">${esc(p.avatar)}</span><div><h2>编辑主帐号</h2><div class="sub">帐号 ${esc(p.id)}</div></div></div>
  <label>昵称<input id="nickname" maxlength="24" value="${esc(p.nickname)}"></label>
  <label>头像<select id="profileAvatar">${Object.entries(PROFILE_AVATARS).map(([avatar,name])=>`<option value="${avatar}" ${avatar===p.avatar?'selected':''}>${avatar} ${name}</option>`).join('')}</select></label>
  <div class="row"><button class="p" data-a="saveProfile">保存资料</button><button data-a="closeProfile">返回</button><span id="profileStatus" class="sub" role="status"></span></div></section>`},
book(){
  if(draft)return review();
  const mistakes=mine().reverse();
  return `<div class="${mistakes.length?'book-layout':''}"><section class="card scan-card"><h3>拍照识别录入</h3><div class="sub" role="status">${scanning?'正在识别，请稍候…':'照片经 AI 识别后，核对并保存错题文字。'}</div>
  <div class="row scan-actions"><label class="image-picker primary-picker"><input type="file" id="scan-camera" accept="image/*" capture="environment" ${scanning?'disabled':''}><span>拍照</span></label>
  <label class="image-picker"><input type="file" id="scan" accept="image/*" ${scanning?'disabled':''}><span>从相册选</span></label></div></section>
  <section aria-label="已保存的错题">${picker()}${mistakes.length?`<div class="row card-actions"><button data-a="tidy">AI 整理分类</button>${Object.keys(S.tax[subj]?.category||{}).length?'<button data-a="untidy">撤销分类</button>':''}</div>${mistakeGroups(mistakes)}`:'<p class="sub">这一科还没有错题。</p>'}</section></div>`;
},
practice(){
  const p=latest(),{list,progress}=practicePlan(subj,S.mistakes,S.attempts);
  const marked=new Map(S.attempts.filter(a=>a.practiceId===p?.id&&a.itemId).map(a=>[a.itemId,a.correct]));
  const visible=p?.items.filter(x=>marked.has(x.id)||!progress.get(pointName(subj,x.point))?.mastered)||[];
  const action=list.length?`<button class="p" data-a="gen">${p?'换一组新题':'出练习题'}</button>`:`<p class="sub">${mine().length?'这一科的错题知识点都已掌握。':'这一科还没有错题。'}</p>`;
  return picker()+`<div class="card practice-dashboard"><div><h3>针对薄弱点出练习</h3>
    <div class="row practice-actions">${action}<button data-a="openPracticeHistory">练习错题历史（${practiceErrors().length}）</button></div><div class="sub">做完对照参考答案，记录对错。</div><p class="fish-feedback" role="status">${esc(fishFeedback)}</p></div>
    <aside class="pet-panel" aria-label="小黑猫">
      <div class="pet-affection"><span aria-hidden="true">♥</span> <output id="affection" aria-label="好感度">${S.affection}</output></div>
      <div class="pet-target" id="petTarget"><div class="pet-head" role="img" aria-label="小黑猫"></div><span class="pet-heart" aria-hidden="true">♥ +5</span></div>
      <div class="fish-reward"><button class="fish-treat" type="button" id="fishTreat" aria-label="喂小猫一条小鱼干" ${S.fish<=0?'disabled':''}>🐟</button><span>小鱼干</span><output class="${S.fish<0?'fish-negative':''}" id="fishBalance" aria-label="小鱼干余额">${S.fish}</output>${S.fish<0?'<button data-a="clearFish" aria-label="清零小鱼干">清零</button>':''}</div>
      <div class="sub pet-hint">拖一条小鱼干给小猫，或直接点鱼干。</div><span class="fish-ghost" id="fishGhost" aria-hidden="true" hidden>🐟</span>
    </aside></div>`+
    visible.map((x,i)=>`<div class="card"><div class="sub">第 ${i+1} 题</div><div class="pre">${esc(x.question)}</div><details><summary>参考答案</summary><div class="pre">${esc(x.answer)}</div></details>${marked.has(x.id)?
    `<p class="practice-result">${marked.get(x.id)?'已记录：做对了':'已记录：做错了'}</p>`:
    `<div class="row"><button data-a="right" data-v="${esc(x.id)}">做对了</button><button data-a="wrong" data-v="${esc(x.id)}">做错了</button></div>`}</div>`).join('');
},
practiceHistory(){
  const errors=practiceErrors(),practices=new Map(S.practices.filter(p=>p.subject===subj).map(p=>[p.id,p]));
  return `<div class="row history-heading"><h2>练习错题历史</h2><button data-a="closePracticeHistory">返回练习</button></div>${picker()}`+
    (errors.length?errors.map(a=>{
      const x=practices.get(a.practiceId)?.items.find(x=>x.id===a.itemId);
      return `<div class="card"><div class="sub">${esc(new Date(a.createdAt).toLocaleString('zh-CN',{hour12:false}))}</div><div class="pre">${esc(x?.question||'题目内容已不可用')}</div>${x?.answer?`<details><summary>参考答案</summary><div class="pre">${esc(x.answer)}</div></details>`:''}<div class="row card-actions"><button data-a="deletePracticeError" data-v="${esc(a.id)}">删除</button></div></div>`;
    }).join(''):'<p class="sub">这一科还没有练习错题。</p>');
},
set(){const c=AI.config,fixed=AI.isDeepSeek(c.base),preset=fixed?DEEPSEEK_BASE:c.base;return `<div class="settings-grid"><div class="card"><h3>AI 接口（兼容 OpenAI 格式）</h3>
  <label>服务商<select id="preset"><option value="">选择后自动填地址</option>${Object.entries(PROVIDERS).map(([url,name])=>`<option value="${url}" ${url===preset?'selected':''}>${name}</option>`).join('')}</select></label>
  ${field('base','接口地址',c.base)}${field('model','模型名称（识别照片要选支持图片的模型）',c.model,fixed)}
  <label>API Key（保存在当前浏览器）<input id="key" type="password" autocomplete="off" value="${esc(c.key)}"></label>
  <div class="row"><button class="p" data-a="cfg">保存并测试</button><button data-a="clearKey">清除 API Key</button></div></div>
  <div class="card"><h3>GitHub 备份</h3>
  <p class="sub">主帐号的错题和资料备份到公开仓库 czmao/cuoti 的 cuoti-backup 分支，内容公开可读。备份不含照片、AI Key 或 GitHub 令牌。</p>
  <label>GitHub 令牌（写入时使用，保存在当前浏览器）<input id="githubToken" type="password" autocomplete="off" value="${esc(GitBackup.token())}"></label>
  <div class="row"><button data-a="saveToken">保存令牌</button><button data-a="clearToken">清除令牌</button><span id="tokenStatus" class="sub" role="status"></span></div>
  <div class="row" style="margin-top:12px"><button class="p" data-a="backupToGitHub">备份到 GitHub</button><button data-a="restoreFromGitHub">从 GitHub 恢复</button></div>
  <p id="backupStatus" class="sub" role="status">恢复会覆盖当前浏览器的错题数据和帐号资料。</p></div></div>`}
};
function renderIdentity(){const p=S.profile;$('identity').innerHTML=`<button class="identity-button" type="button" data-a="openProfile" aria-label="编辑主帐号资料"><span class="avatar" aria-hidden="true">${esc(p.avatar)}</span><span class="identity-name">${esc(p.nickname)}</span></button>`}
function render(){
  const activeTab=tab==='practiceHistory'?'practice':tab;
  $('nav').innerHTML=Object.entries(TABS).map(([k,v])=>`<button class="${k===activeTab?'on':''}" data-a="tab" data-v="${k}">${v}</button>`).join('');
  renderIdentity();$('main').innerHTML=views[tab]();
  if(tab==='practice')bindFishDrag(feedCat);
}

function updateModelField(){
  const base=$('base').value.trim(),model=$('model'),fixed=AI.isDeepSeek(base);
  $('preset').value=fixed?DEEPSEEK_BASE:Object.hasOwn(PROVIDERS,base)?base:'';
  if(fixed)model.value=DEEPSEEK_MODEL;
  else if(model.readOnly)model.value='';
  model.readOnly=fixed;
}

// 压缩后的识别图片只留在内存里，供发送和核对
function shrink(src,max){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.85))};i.onerror=()=>no(new Error('图片读取失败'));i.src=src})}

// 返回 false 表示不需要重画界面
const acts={
tab:v=>{tab=v},subj:v=>{subj=v},
openPracticeHistory:()=>{tab='practiceHistory';scrollTo(0,0)},
closePracticeHistory:()=>{tab='practice';scrollTo(0,0)},
async clearFish(){
  const cleared=await DB.clearNegativeFish();
  fishFeedback=cleared?'小鱼干已清零，重新出发！':'';
  await reload()
},
async deletePracticeError(id){
  if(!confirm('删除这次练习错题记录？'))return false;
  await DB.deletePracticeError(id);fishFeedback='';await reload()
},
openProfile:()=>{if(tab==='profile')return false;profileReturn=tab;tab='profile'},
closeProfile:()=>{tab=profileReturn},
async saveProfile(){
  const nickname=$('nickname').value.trim(),avatar=$('profileAvatar').value;
  await DB.put({profiles:[{id:OWNER_ACCOUNT,nickname,avatar}]});
  S.profile=await DB.get('profiles',OWNER_ACCOUNT);
  renderIdentity();
  if(tab==='profile'){$('nickname').value=S.profile.nickname;$('profileStatus').textContent='资料已保存'}
  return false;
},
drop:()=>{if(!confirm('放弃这次识别结果？'))return false;draft=null},
async keepAll(){const chosen=draft.items.filter(q=>q.keep);
  if(!chosen.length)throw new Error('还没有勾选题目');
  if(chosen.some(q=>!q.subject))throw new Error('勾选的题里有未开通的科目，请改科目或取消勾选');
  const now=new Date().toISOString(),rows=[],repeats=[];
  for(const c of chosen){
    const existing=!c.isNew&&find(c.dupOf);
    if(existing&&!existing.deletedAt)repeats.push(again(existing));
    else{
      if(!c.question.trim()||!c.point.trim()||!c.category.trim())throw new Error('请填写勾选新题的题干、大类和知识点');
      rows.push({c,id:uid()});
    }
  }
  await DB.put({attempts:repeats,questions:rows.map(({c,id})=>({id,text:c.question.trim(),studentAnswer:c.wrongAnswer.trim(),source:'photo',createdAt:now,deletedAt:null,history:[]})),
    analyses:rows.map(({c,id})=>analysis(id,{subject:c.subject,category:c.category.trim(),point:c.point.trim(),tags:cleanTags(c.tagText.split(/[,，、\n]+/)),level:mistakeLevel(c.level),correctAnswer:c.correctAnswer.trim(),by:'ai',model:draft.model}))});
  subj=chosen[0].subject;draft=null;await reload();scrollTo(0,0);alert('新收 '+rows.length+' 道，重复记错 '+repeats.length+' 道')},
async del(v){if(!confirm('删除这道错题？'))return false;
  await DB.put({questions:[{...await DB.get('questions',v),deletedAt:new Date().toISOString()}]});await reload()},
async star(v){const m=find(v);
  await DB.put({analyses:[{id:v,starred:!m.starred,updatedAt:new Date().toISOString()}]});await reload()},
async gen(){
  const s=subj,{list,focus,progress}=practicePlan(s,S.mistakes,S.attempts),model=AI.config.model;
  if(!list.length)throw new Error('这一科暂时没有待练习的错题');
  const mastered=[...progress].filter(([,p])=>p.mastered).map(([point])=>point);
  const {items,tagged}=await AI.makePractice(SUBJECTS[s],list,focus,knownPoints()[s],mastered);
  const taggedPoints=new Map(tagged.map(t=>[t.id,pointName(s,t.point)]));
  const allowed=new Set([...list.map(m=>m.point),...taggedPoints.values()].filter(Boolean));
  const activeProgress=pointProgress(s,S.mistakes,S.attempts);
  const kept=items.map(x=>({...x,point:pointName(s,x.point)})).filter(x=>x.question&&allowed.has(x.point)&&!activeProgress.get(x.point)?.mastered);
  const updates=[...taggedPoints].map(([id,point])=>({id,point,by:'ai',model,updatedAt:new Date().toISOString()}));
  if(!kept.length){
    if(updates.length)await DB.put({analyses:updates});
    await reload();
    alert('这次没有生成符合待练习知识点的题目');
    return
  }
  await DB.put({analyses:updates,practices:[{id:uid(),subject:s,createdAt:new Date().toISOString(),model,mistakeIds:list.map(m=>m.id),items:kept.slice(0,5)}]});fishFeedback='';await reload()
},
async tidy(){const s=subj,points=[...new Set([...knownPoints()[s],...S.attempts.filter(a=>a.subject===s&&a.point).map(a=>a.point)])];
  if(!points.length)throw new Error('还没有可整理的知识点');
  const items=await AI.classify(SUBJECTS[s],points);if(!items.length)throw new Error('没有得到分类结果，请再试一次');
  const merges=items.filter(x=>x.from!==x.to);
  if(!confirm((merges.length?'将归并：\n'+merges.map(x=>x.from+' → '+x.to).join('\n'):'没有需要归并的名称，只更新大类')+'\n\n是否应用？'))return false;
  const old=S.tax[s]||{alias:{},category:{}},map=Object.fromEntries(items.map(x=>[x.from,x.to]));
  const alias=Object.fromEntries(Object.entries(old.alias).map(([k,v])=>[k,map[v]||v]));
  for(const x of merges)alias[x.from]=x.to;
  await DB.put({taxonomy:[{id:s,alias,category:{...old.category,...Object.fromEntries(items.map(x=>[x.to,x.category]))},model:AI.config.model,updatedAt:new Date().toISOString()}]});await reload()},
async untidy(){if(!confirm('撤销这一科的归并和大类？'))return false;await DB.put({taxonomy:[{id:subj,alias:{},category:{},updatedAt:new Date().toISOString()}]});await reload()},
right:v=>record(v,true),wrong:v=>record(v,false),
async cfg(){const c={base:$('base').value.trim(),model:$('model').value.trim(),key:$('key').value.trim()};
  if(c.base&&!c.base.startsWith('https://'))throw new Error('接口地址要以 https:// 开头');
  AI.save(c);await AI.chat('只回复：好');alert('连接成功');return false},
clearKey(){AI.save({...AI.config,key:''});$('key').value='';return false},
saveToken(){const token=$('githubToken').value.trim();
  if(!token.startsWith('github_pat_'))throw new Error('请输入 GitHub 细粒度令牌（以 github_pat_ 开头）');
  GitBackup.saveToken(token);$('githubToken').value=token;$('tokenStatus').textContent='已保存在当前浏览器';return false},
clearToken(){GitBackup.clearToken();$('githubToken').value='';$('tokenStatus').textContent='已从当前浏览器清除';return false},
async backupToGitHub(){const status=$('backupStatus');
  await GitBackup.save();status.textContent='已备份到 GitHub';return false},
async restoreFromGitHub(){const status=$('backupStatus');
  const backup=await GitBackup.load();
  if(!confirm('用主帐号的 GitHub 备份覆盖当前浏览器的错题数据和帐号资料？'))return false;
  await DB.restore(backup);draft=null;fishFeedback='';await reload();
  renderIdentity();status.textContent='已从 GitHub 恢复';return false}
};

document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const label=b.textContent;b.disabled=true;b.textContent='请稍候…';
  try{if(await acts[b.dataset.a](b.dataset.v)!==false)render()}catch(x){alert(x.message)}
  b.disabled=false;b.textContent=label});
document.addEventListener('input',e=>{
  const t=e.target,k=t.dataset.k;
  if(k&&draft)draft.items[t.closest('[data-n]').dataset.n][k]=t.type==='checkbox'?t.checked:t.value;
  if(t.id==='base')updateModelField();
});
document.addEventListener('change',async e=>{const t=e.target;
  if((t.id==='scan-camera'||t.id==='scan')&&t.files[0]&&!scanning){
    const file=t.files[0];
    const panel=t.closest('.scan-card');
    scanning=true;
    panel.querySelectorAll('input[type=file]').forEach(input=>{input.disabled=true});
    panel.querySelector('[role=status]').textContent='正在识别，请稍候…';
    try{await recognize(file)}catch(x){alert(x.message)}finally{scanning=false}
    if(tab==='book')render();
    return
  }
  if(t.id==='preset'&&t.value){$('base').value=t.value;updateModelField()}
  if(t.id==='profileAvatar')$('profileAvatarPreview').textContent=t.value;
  if(t.dataset.level){
    try{await DB.put({analyses:[{id:t.dataset.level,level:mistakeLevel(t.value),updatedAt:new Date().toISOString()}]});await reload();render()}catch(x){alert(x.message)}
  }
});

AI.load();
DB.open().then(async()=>{await reload();render();navigator.storage?.persist?.()}).catch(()=>alert('无法打开本地数据库'));
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
