// 界面层
const TABS={book:'错题本',practice:'练习',set:'设置'};
let draft=null,tab='book',subj='math',editId=null,S={mistakes:[],practices:[],attempts:[],analyses:[],orphans:[]};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 界面用的 mistakes 是“原题 + 分析”的临时组合，不单独存储。照片按需读取
async function reload(){
  const [questions,analyses,practices,rawAttempts,photoIds,taxonomy]=await Promise.all([DB.all('questions'),DB.all('analyses'),DB.all('practices'),DB.all('attempts'),DB.keys('photos'),DB.all('taxonomy')]);
  const tax=Object.fromEntries(taxonomy.map(t=>[t.id,t])),name=(s,p)=>tax[s]?.alias[p]||p;
  const attempts=rawAttempts.map(a=>({...a,point:name(a.subject,a.point)}));
  const by=new Map(analyses.map(a=>[a.id,a])),used=new Set([...questions,...rawAttempts].map(q=>q.photoId));
  S={tax,analyses,practices,attempts,orphans:photoIds.filter(id=>!used.has(id)),
    mistakes:questions.map(q=>{const a=by.get(q.id)||{};return {id:q.id,subject:a.subject||'math',question:q.text,wrongAnswer:q.studentAnswer,correctAnswer:a.correctAnswer||'',tags:a.point?[name(a.subject,a.point)]:[],imageId:q.photoId,createdAt:q.createdAt,deletedAt:q.deletedAt}})};
}
const photoTag=id=>id?`<img class="q" data-img="${esc(id)}" alt="原照片">`:'';
async function fillPhotos(){for(const img of document.querySelectorAll('img[data-img]')){const p=await DB.get('photos',img.dataset.img);if(p)img.src=p.data}}
const analysis=(id,o)=>({id,subject:'math',point:'',correctAnswer:'',by:'user',model:'',...S.analyses.find(a=>a.id===id),...o,updatedAt:new Date().toISOString()});
const category=(s,p)=>S.tax[s]?.category[p]||'';
const label=(s,p)=>p?(category(s,p)?category(s,p)+' · ':'')+p:'';
const again=(m,photoId)=>({id:uid(),questionId:m.id,photoId,subject:m.subject,point:m.tags[0]||'',correct:false,createdAt:new Date().toISOString()});
const knownPoints=()=>Object.fromEntries(Object.keys(SUBJECTS).map(k=>[k,[...new Set(S.mistakes.filter(m=>m.subject===k&&!m.deletedAt).flatMap(m=>m.tags))]]));
async function recognize(photoId){const photo=await DB.get('photos',photoId);
  const items=await AI.readPhoto(await shrink(photo.data,2200),knownPoints());
  await findDuplicates(items,S.mistakes);draft={photoId,items}}
const mine=()=>S.mistakes.filter(m=>m.subject===subj&&!m.deletedAt).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
const find=id=>S.mistakes.find(m=>m.id===id);
const latest=()=>S.practices.filter(p=>p.subject===subj).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).pop();
async function record(itemId,correct){const p=latest(),x=p.items.find(x=>x.id===itemId);
  await DB.put({attempts:[{id:p.id+'_'+x.id,practiceId:p.id,itemId,subject:p.subject,point:x.point,correct,createdAt:new Date().toISOString()}]});await reload()}

const picker=()=>`<div class="row" style="margin-bottom:12px">${Object.entries(SUBJECTS).map(([k,v])=>`<button class="${k===subj?'p':''}" data-a="subj" data-v="${k}">${v.name}</button>`).join('')}</div>`;
const field=(id,label,v,area)=>`<label>${label}${area?`<textarea id="${id}">${esc(v)}</textarea>`:`<input id="${id}" value="${esc(v)}">`}</label>`;
const item=m=>`<div class="card"><div class="sub">${esc(label(m.subject,m.tags[0])||'知识点待标注')}</div><div class="pre">${esc(m.question)}</div>${photoTag(m.imageId)}
<details><summary>答案</summary><div class="pre">我的答案：${esc(m.wrongAnswer)}\n正确答案：${esc(m.correctAnswer)}</div></details>
<div class="row" style="margin-top:8px"><button data-a="edit" data-v="${esc(m.id)}">修改</button><button data-a="del" data-v="${esc(m.id)}">删除</button></div></div>`;

function review(){return `<div class="card"><h3>识别出 ${draft.items.length} 道题</h3><div class="sub">勾选要收进错题本的题，核对文字和科目。打勾判对的题默认不选。</div>${photoTag(draft.photoId)}</div>`+
  draft.items.map((q,i)=>`<div class="card" data-n="${i}"><label class="row"><input type="checkbox" style="width:auto" data-k="keep" ${q.keep?'checked':''}> 收进错题本</label>${q.dupOf?`<div class="sub">⚠️ 疑似重复，保存时只记“又错了一次”。已有题目：${esc(find(q.dupOf)?.question)}</div><label class="row"><input type="checkbox" style="width:auto" data-k="isNew"> 不是同一道，按新题收</label>`:''}
  <label>科目<select data-k="subject"><option value="">其他科目（暂未开通）</option>${Object.entries(SUBJECTS).map(([k,v])=>`<option value="${k}" ${k===q.subject?'selected':''}>${v.name}</option>`).join('')}</select></label>
  ${[['question','题目'],['wrongAnswer','我的答案'],['correctAnswer','正确答案（AI 给的要核对）'],['point','知识点']].map(([k,l])=>`<label>${l}<textarea data-k="${k}" style="min-height:${k==='question'?100:44}px">${esc(q[k])}</textarea></label>`).join('')}</div>`).join('')+
  '<div class="row"><button class="p" data-a="keepAll">保存勾选的题</button><button data-a="drop">放弃</button></div>'}

const views={
book(){if(draft)return review();const m=find(editId)||{};return (editId?'':`<div class="card"><h3>拍照识别录入</h3><div class="sub">整页拍下来，混合科目也可以。识别后核对再保存。</div><input type="file" id="scan" accept="image/*">${S.orphans.map((id,i)=>`<div>${photoTag(id)}<button data-a="retry" data-v="${esc(id)}">识别这张未录入的照片</button></div>`).join('')}</div>`)+picker()+`<div class="card"><h3>${editId?'修改错题':'手动添加'}</h3>
  ${field('point','知识点（可留空，出题时 AI 会标注）',m.tags?.[0])}
  ${field('q','题目（拍照的话可以只写几个字）',m.question,true)}
  <label>题目照片（可选）<input type="file" id="img" accept="image/*"></label>
  ${field('mine','我的答案',m.wrongAnswer)}${field('right','正确答案（不知道可留空）',m.correctAnswer)}
  <button class="p" data-a="add">保存</button> ${editId?'<button data-a="cancel">取消</button>':''}</div>`+(mine().length?`<div class="row" style="margin-bottom:12px"><button data-a="tidy">AI 整理分类</button>${Object.keys(S.tax[subj]?.category||{}).length?'<button data-a="untidy">撤销分类</button>':''}</div>`:'')+mine().reverse().sort((a,b)=>category(subj,a.tags[0]).localeCompare(category(subj,b.tags[0]),'zh')).map(item).join('')},
practice(){const p=latest();
  const weak=weakPoints(subj,S.mistakes,S.attempts).slice(0,5);
  const mark=x=>{const a=S.attempts.find(a=>a.id===p.id+'_'+x.id);
    return `<div class="row"><button class="${a?.correct===true?'p':''}" data-a="right" data-v="${esc(x.id)}">做对了</button><button class="${a?.correct===false?'p':''}" data-a="wrong" data-v="${esc(x.id)}">做错了</button></div>`};
  return picker()+(weak.length?`<div class="card"><h3>现在最该补的</h3>${weak.map((w,i)=>`<div>${i+1}. ${esc(label(subj,w.point))} <span class="sub">累计错 ${w.wrong} 次，最近连对 ${w.streak} 次</span></div>`).join('')}</div>`:'')+
  `<div class="card"><h3>针对薄弱点出练习</h3><button class="p" data-a="gen">${p?'换一组新题':'出 5 道题'}</button><div class="sub">先在纸上做，对完答案点“做对了”或“做错了”。AI 出的题和答案可能有错，请家长抽查。</div></div>`+
  (p?p.items.map((x,i)=>`<div class="card"><div class="sub">第 ${i+1} 题 · ${esc(x.point)}</div><div class="pre">${esc(x.question)}</div><details><summary>参考答案</summary><div class="pre">${esc(x.answer)}</div></details>${mark(x)}</div>`).join(''):'')},
set(){const c=AI.config;return `<div class="card"><h3>AI 接口（兼容 OpenAI 格式）</h3>
  <label>服务商<select id="preset"><option value="">选择后自动填地址</option><option value="https://api.deepseek.com">DeepSeek</option><option value="https://dashscope.aliyuncs.com/compatible-mode/v1">通义千问（阿里云百炼）</option><option value="https://api.moonshot.cn/v1">Kimi</option><option value="https://open.bigmodel.cn/api/paas/v4">智谱</option></select></label>
  ${field('base','接口地址',c.base)}${field('model','模型名称（识别照片要选支持图片的模型）',c.model)}
  <label>API Key（只存在这台设备）<input id="key" type="password" value="${esc(c.key)}"></label>
  <button class="p" data-a="cfg">保存并测试</button></div>
  <div class="card"><h3>备份</h3><div class="sub">建议每周导出一次。备份里不含 API Key。</div><button data-a="export">导出备份</button><label>导入备份（会覆盖现有数据）<input type="file" id="imp" accept=".jsonl,.json"></label></div>`}
};
function render(){queueMicrotask(fillPhotos);$('nav').innerHTML=Object.entries(TABS).map(([k,v])=>`<button class="${k===tab?'on':''}" data-a="tab" data-v="${k}">${v}</button>`).join('');$('main').innerHTML=views[tab]()}

// 只缩小发给 AI 的副本，存下来的原照片不动
function shrink(src,max){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.85))};i.onerror=()=>no(new Error('图片读取失败'));i.src=src})}
const readFile=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(new Error('图片读取失败'));r.readAsDataURL(f)});
async function newPhoto(file){const data=await readFile(file);await shrink(data,100);return {id:uid(),data,createdAt:new Date().toISOString()}}

// 返回 false 表示不需要重画界面
const acts={
tab:v=>{tab=v;editId=null},subj:v=>{subj=v;editId=null},cancel:()=>{editId=null},
drop:async()=>{if(!confirm('放弃识别结果？原照片会保留，可以重新识别'))return false;draft=null;await reload()},
async keepAll(){const chosen=draft.items.filter(q=>q.keep);
  if(!chosen.length)throw new Error('还没有勾选题目');
  if(chosen.some(q=>!q.subject))throw new Error('勾选的题里有未开通的科目，请改科目或取消勾选');
  const now=new Date().toISOString(),rows=chosen.filter(c=>!c.dupOf||c.isNew).map(c=>({c,id:uid()}));
  const repeats=chosen.filter(c=>c.dupOf&&!c.isNew).map(c=>again(find(c.dupOf),draft.photoId));
  await DB.put({attempts:repeats,questions:rows.map(({c,id})=>({id,photoId:draft.photoId,text:c.question,studentAnswer:c.wrongAnswer,source:'photo',createdAt:now,deletedAt:null,history:[]})),
    analyses:rows.map(({c,id})=>analysis(id,{subject:c.subject,point:c.point.trim(),correctAnswer:c.correctAnswer,by:'ai',model:AI.config.model}))});
  subj=chosen[0].subject;draft=null;await reload();scrollTo(0,0);alert('新收 '+rows.length+' 道，重复记错 '+repeats.length+' 道')},
async add(){const old=editId?await DB.get('questions',editId):null,now=new Date().toISOString(),file=$('img').files[0],photos=[];
  const q={id:uid(),photoId:null,source:'manual',createdAt:now,deletedAt:null,history:[],...old};
  const text=$('q').value.trim(),studentAnswer=$('mine').value.trim();
  // 原题被人工改动时，旧内容留在 history 里
  if(old&&(old.text!==text||old.studentAnswer!==studentAnswer||file))q.history=[...old.history,{text:old.text,studentAnswer:old.studentAnswer,photoId:old.photoId,replacedAt:now}];
  q.text=text;q.studentAnswer=studentAnswer;
  if(!old&&text){const c={subject:subj,question:text};await findDuplicates([c],S.mistakes).catch(()=>{}); // 没网时照常保存
    const m=c.dupOf&&find(c.dupOf);
    if(m&&confirm('疑似已有这道题：\n'+m.question+'\n\n确定 = 记一次“又错了”\n取消 = 仍按新题保存')){await DB.put({attempts:[again(m,null)]});await reload();return}}
  if(file){const p=await newPhoto(file);photos.push(p);q.photoId=p.id}
  if(!q.text&&!q.photoId)throw new Error('请写题目或上传照片');
  await DB.put({photos,questions:[q],analyses:[analysis(q.id,{subject:subj,point:$('point').value.trim(),correctAnswer:$('right').value.trim(),by:'user'})]});editId=null;await reload()},
retry:async v=>{await recognize(v)},
edit:v=>{editId=v;scrollTo(0,0)},
async del(v){if(!confirm('删除这道错题？'))return false;
  await DB.put({questions:[{...await DB.get('questions',v),deletedAt:new Date().toISOString()}]});await reload()},
async gen(){const s=subj,all=mine().reverse();if(!all.length)throw new Error('这一科还没有错题，先添加几道');
  const weak=weakPoints(s,S.mistakes,S.attempts).map(w=>w.point),focus=weak.slice(0,3);
  // 没标知识点的和薄弱点的错题优先发给 AI
  const rank=m=>!m.tags?.[0]?0:focus.includes(m.tags[0])?1:2;
  const list=all.sort((a,b)=>rank(a)-rank(b)).slice(0,20);
  const known=[...new Set([...weak,...S.mistakes.filter(m=>m.subject===s).flatMap(m=>m.tags||[])])];
  const copies=new Map();
  for(const id of [...new Set(list.map(m=>m.imageId).filter(Boolean))].slice(0,4)){const p=await DB.get('photos',id);if(p)copies.set(id,await shrink(p.data,1600))}
  const {items,tagged}=await AI.makePractice(SUBJECTS[s],list,m=>copies.get(m.imageId),focus,known);
  await DB.put({analyses:tagged.map(t=>analysis(t.id,{point:t.point,by:'ai',model:AI.config.model})),practices:[{id:uid(),subject:s,createdAt:new Date().toISOString(),model:AI.config.model,mistakeIds:list.map(m=>m.id),items}]});await reload()},
async tidy(){const s=subj,points=[...new Set([...knownPoints()[s],...S.attempts.filter(a=>a.subject===s&&a.point).map(a=>a.point)])];
  if(points.length<2)throw new Error('知识点还太少，不需要整理');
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
async export(){const a=document.createElement('a');a.href=URL.createObjectURL(await DB.dump());a.download='错题备份-'+new Date().toLocaleDateString('sv')+'.jsonl';a.click();return false}
};

document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const label=b.textContent;b.disabled=true;b.textContent='请稍候…';
  try{if(await acts[b.dataset.a](b.dataset.v)!==false)render()}catch(x){alert(x.message)}
  b.disabled=false;b.textContent=label});
document.addEventListener('input',e=>{const k=e.target.dataset.k;if(k&&draft)draft.items[e.target.closest('[data-n]').dataset.n][k]=e.target.type==='checkbox'?e.target.checked:e.target.value});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='scan'&&t.files[0]){const box=t.closest('.card');t.disabled=true;box.querySelector('.sub').textContent='正在识别，请稍候…';
    // 先存原照片，识别失败也不会丢
    try{let p=await newPhoto(t.files[0]),old=null;
      for(const id of await DB.keys('photos')){const x=await DB.get('photos',id);if(x.data===p.data){old=x;break}}
      if(old){if(!confirm('这张照片已经导入过，要重新识别吗？')){render();return}p=old}else await DB.put({photos:[p]});await reload();await recognize(p.id)}catch(x){alert(x.message)}render();return}
  if(t.id==='preset'&&t.value)$('base').value=t.value;
  if(t.id==='imp'&&t.files[0]&&confirm('用备份覆盖现有数据？')){
    try{await DB.restore(t.files[0]);await reload();alert('导入完成')}catch(x){alert(x.message)}t.value=''}});

AI.load();
DB.open().then(async()=>{await reload();render();navigator.storage?.persist?.()}).catch(()=>alert('无法打开本地数据库'));
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
