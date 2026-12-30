// 界面层
const APP_VERSION=72;
const TABS={book:'错题本',practice:'练习'};
const DISCLOSURE_ICON=`<svg class="disclosure-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
const PROVIDERS={
  [DEEPSEEK_BASE]:'DeepSeek',
  'https://dashscope.aliyuncs.com/compatible-mode/v1':'通义千问（阿里云百炼）',
  'https://api.moonshot.cn/v1':'Kimi',
  'https://open.bigmodel.cn/api/paas/v4':'智谱'
};
const demo=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('demo');
const PRACTICE_DEMO=demo==='practice',BOOK_DEMO=demo==='book',SETTLEMENT_DEMO=demo==='settlement';
const DEMO=PRACTICE_DEMO||BOOK_DEMO||SETTLEMENT_DEMO;
const DEMO_QUESTIONS=[
  {q:'与 0.375 相等的分数是哪一项？\nA. 3/4　　B. 3/8　　C. 5/8　　D. 7/8',answer:'B. 3/8',process:'0.375 = 375/1000。分子和分母同时除以 125，化简得到 3/8。'},
  {q:'一件书包原价 160 元，打八五折后售价是多少元？',answer:'136 元',process:'八五折表示按原价的 85% 出售。160 × 0.85 = 136（元）。'},
  {q:'一个长方形花圃长 12 米、宽 8 米。沿花圃内侧四周留出 1 米宽的小路，中间种花的面积是多少平方米？',answer:'60 平方米',process:'小路占去了长和宽各两边的 1 米。种花区长 12 − 2 = 10 米，宽 8 − 2 = 6 米。面积是 10 × 6 = 60 平方米。'},
  {q:'计算 3/4 + 2/3 − 1/6。',answer:'5/4（1 又 1/4）',process:'先算 2/3 − 1/6 = 4/6 − 1/6 = 1/2。再算 3/4 + 1/2 = 3/4 + 2/4 = 5/4。'}
];
const DEMO_VARIANTS=[
  {q:'将小数 0.625 化成最简分数。',answer:'5/8',process:'0.625 = 625/1000。分子和分母同时除以 125。'},
  {q:'一本书原价 60 元，打七五折后售价是多少元？',answer:'45 元',process:'60 × 0.75 = 45（元）。'},
  {q:'长方形花圃长 15 米、宽 9 米，沿内侧四周留 1 米宽的小路，种花区面积是多少平方米？',answer:'91 平方米',process:'种花区长 13 米、宽 7 米，面积是 13 × 7 = 91（平方米）。'},
  {q:'计算 5/6 − 1/4 + 1/3。',answer:'11/12',process:'通分后得到 10/12 − 3/12 + 4/12 = 11/12。'}
];
function fishCookie(highlight){
  const [dough,crust,glaze,imprint]=highlight?['#ffc46c','#8e431b','#ffebbb','#a95b27']:['#edb777','#a35f30','#f9d5a4','#bb7842'];
  return `<svg class="fish-icon ${highlight?'fish-highlight':'fish-normal'}" viewBox="0 0 46 27" width="34" height="23" aria-hidden="true">
  <path fill="${dough}" stroke="${crust}" stroke-width="1.6" stroke-linejoin="round" d="M32 8 41 4q2-1 1 2l-2 7 2 7q1 3-1 2l-9-4c-5 4-10 5-16 5C9 23 3 19 3 14S9 5 16 4c6-1 11 1 16 4Z"/>
  <path fill="none" stroke="${glaze}" stroke-width="1.6" stroke-linecap="round" d="M6 11c3-4 10-6 16-4m13 2 4-2"/>
  <path fill="none" stroke="${imprint}" stroke-width="1.25" stroke-linecap="round" d="M14 7c3 3 4 9 0 13m5-11q5 3 0 6m4-3q5 3 0 6m2-10q5 3 0 6m4-2q4 3 0 5m5-5 5-4m-5 6 5 4m-32-4 3 1"/>
  <circle cx="10" cy="11.6" r="1.4" fill="#794321"/></svg>`;
}
const FISH_COOKIE_REST=fishCookie(false);
const FISH_COOKIE=FISH_COOKIE_REST+fishCookie(true);
const FISH_BITE_CENTER='C.48 .57 .54 .57 .59 .54';
const FISH_BITE_LEFT='M0 .20 C.06 .23 .07 .39 .16 .49 Q.25 .62 .36 .55 Q.39 .53 .43 .52';
const FISH_BITE_RIGHT_EDGE='C.72 .46 .79 .26 .83 .10 Q.85 .01 .88 0 H1';
const FISH_BITE_SHAPES=`<svg class="pet-bite-shapes" aria-hidden="true" width="0" height="0"><defs>
  <clipPath id="fishBiteCenter" clipPathUnits="objectBoundingBox">
    <path d="M0 0 H.20 C.26 0 .24 .36 .43 .52 ${FISH_BITE_CENTER} ${FISH_BITE_RIGHT_EDGE} V1 H0 Z"/>
  </clipPath>
  <clipPath id="fishBiteLeft" clipPathUnits="objectBoundingBox">
    <path d="${FISH_BITE_LEFT} ${FISH_BITE_CENTER} ${FISH_BITE_RIGHT_EDGE} V1 H0 Z"/>
  </clipPath>
  <clipPath id="fishBiteRight" clipPathUnits="objectBoundingBox">
    <path d="${FISH_BITE_LEFT} ${FISH_BITE_CENTER} C.64 .54 .67 .56 .72 .57 C.82 .61 .89 .50 .93 .43 Q.97 .35 1 .31 V1 H0 Z"/>
  </clipPath>
  <clipPath id="fishBiteTail" clipPathUnits="objectBoundingBox">
    <path d="${FISH_BITE_LEFT} C.452 .542 .476 .554 .50 .56 C.48 .62 .43 .69 .43 .76 Q.43 .90 .49 1 H0 Z"/>
  </clipPath>
</defs></svg>`;
let draft=null,scanning=false,tab='book',profileReturn='book',profileAvatarDraft=DEFAULT_PROFILE,subj='math';
let feedingCat=false,pendingFeeds=0,affectionBeforeFeed=null;
let positionPet;
let settingsReturn={tab:'book',scroll:0};
const practicePages=new Map();
const starUpdates=new Set();
function practicePage(subject=subj){
  if(!practicePages.has(subject))practicePages.set(subject,{
    view:'',harder:false,generating:false,revealed:'',openProcesses:new Set(),historyGroups:new Set(),feedback:''
  });
  return practicePages.get(subject);
}
const isPracticeVisible=subject=>tab==='practice'&&subj===subject;
let mistakeObserver;
let S={mistakes:[],practices:[],attempts:[],analyses:[],tax:{},profile:DEFAULT_PROFILE,fish:0,affection:0};
const $=id=>document.getElementById(id);
const openScanCamera=createScanCamera({capturePhoto:scanPhoto,openLibrary:()=>$('scan')?.click(),openNative:()=>$('scan-camera')?.click()});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cleanTags=values=>[...new Set((Array.isArray(values)?values:[]).filter(v=>typeof v==='string').map(v=>v.trim()).filter(v=>v&&v!=='星标'))];
const splitTags=text=>cleanTags(text.split(/[,，、\n]+/));
const visibleTags=(subject,tags)=>subject==='english'?tags.filter(tag=>!englishQuestionFormats(tag).length):tags;
const knowledgeLabel=(subject,label)=>subject==='english'?englishKnowledgePoint(label):label;
const topicKey=(s,p)=>s+'\0'+p;
// 界面用的 mistakes 是“原题 + 分析”的临时组合，不单独存储
async function reload(){
  const [questions,analyses,practices,{attempts:rawAttempts,balance:fish,affection},taxonomy,profile]=await Promise.all([DB.all('questions'),DB.all('analyses'),DB.all('practices'),DB.practiceResults(),DB.all('taxonomy'),DB.get('profiles',OWNER_ACCOUNT)]);
  const tax=Object.fromEntries(taxonomy.map(t=>[t.subject,t])),name=(s,p)=>tax[s]?.alias?.[p]||p;
  const attempts=rawAttempts.map(a=>({...a,point:name(a.subject,a.point)}));
  const by=new Map(analyses.map(a=>[a.id,a])),categories=new Map();
  const mistakes=questions.map(q=>{
    const a=by.get(q.id)||{},subject=a.subject||'math',point=name(subject,a.point)||'';
    if(!q.deletedAt&&point&&a.category&&!categories.has(topicKey(subject,point)))categories.set(topicKey(subject,point),a.category);
    return {id:q.id,subject,question:q.text,diagrams:q.diagrams||[],pitfall:a.pitfall,point,tags:visibleTags(subject,cleanTags(a.tags)),level:mistakeLevel(a.level),starred:!!a.starred,createdAt:q.createdAt,deletedAt:q.deletedAt};
  });
  S={tax,analyses,practices,attempts,profile,categories,mistakes,fish,affection};
}
const analysis=(id,o)=>({id,subject:'math',point:'',correctAnswer:'',by:'user',model:'',...S.analyses.find(a=>a.id===id),...o,updatedAt:new Date().toISOString()});
const pointName=(s,p)=>S.tax[s]?.alias?.[p]||p;
const category=(s,p)=>S.tax[s]?.category?.[p]||S.categories.get(topicKey(s,p))||'';
function displayClassification(subject,point){
  const standard=subject==='english'?englishClassForPoint(point):null;
  const name=S.tax[subject]?.category?.[point]||standard?.category||category(subject,point);
  return {point:standard?.point??knowledgeLabel(subject,point),category:knowledgeLabel(subject,name)};
}
const again=m=>({id:uid(),questionId:m.id,subject:m.subject,point:m.point,correct:false,createdAt:new Date().toISOString()});
const knownPoints=()=>Object.fromEntries(Object.keys(SUBJECTS).map(k=>[k,[...new Set(S.mistakes.filter(m=>m.subject===k&&!m.deletedAt&&m.point).map(m=>m.point))]]));
const knownClassifications=()=>Object.fromEntries(Object.entries(knownPoints()).map(([subject,points])=>{
  const groups=points.map(point=>displayClassification(subject,point)).filter(({point})=>point);
  return [subject,[...new Map(groups.map(group=>[group.point,group])).values()]];
}));
function useIntakeClassification(item,known,batchCategories){
  let point=pointName(item.subject,item.point.trim()),suggestedCategory=item.category.trim();
  if(item.subject==='english'){
    const tags=splitTags(item.tagText);
    item.formatTags=cleanTags([...(item.formatTags??[]),...englishQuestionFormats([item.point,point,item.category,...tags].join(' '))]);
    item.tagText=visibleTags(item.subject,tags).join('，');
    const standard=englishClassForPoint(point);
    point=standard?.point??englishKnowledgePoint(point);
    suggestedCategory=standard?.category??englishKnowledgePoint(suggestedCategory);
  }
  item.point=point;
  item.category=suggestedCategory;
  if(!point)return;
  const key=topicKey(item.subject,point);
  const existing=known[item.subject]?.find(group=>group.point===point);
  const name=existing?.category||knowledgeLabel(item.subject,category(item.subject,point))||batchCategories.get(key)||suggestedCategory;
  item.category=name;
  if(name)batchCategories.set(key,name);
}
async function recognize(file){
  const src=URL.createObjectURL(file),image=new Image();
  try{
    image.src=src;
    try{await image.decode()}catch{throw new Error('图片读取失败')}
    const preview=photoPreview(image),model=AI.config.model;
    const known=knownClassifications(),items=await AI.readPhoto(preview,known),batchCategories=new Map();
    for(const q of items){
      q.tagText=cleanTags(q.tags).join('，');
      useIntakeClassification(q,known,batchCategories);
      q.diagrams=cropQuestionDiagrams(image,q.figureBoxes);
    }
    let dedupFailed=false;
    try{await findDuplicates(items,S.mistakes)}catch{dedupFailed=true}
    draft={preview,items,model,dedupFailed};
  }finally{
    URL.revokeObjectURL(src);
  }
}
const mine=()=>S.mistakes.filter(m=>m.subject===subj&&!m.deletedAt);
const find=id=>S.mistakes.find(m=>m.id===id);
const latest=(subject=subj)=>S.practices.filter(p=>p.subject===subject).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).pop();
const practiceAttempts=()=>S.attempts.filter(a=>a.subject===subj&&a.practiceId&&a.itemId&&typeof a.correct==='boolean');
const practiceErrors=(attempts=practiceAttempts())=>attempts.filter(a=>!a.correct).sort(sortByNewest);

function groupsByTopic(items){
  const groups=new Map();
  for(const item of items){
    const {point,category:name}=displayClassification(subj,item.point||'');
    if(!groups.has(name))groups.set(name,new Map());
    const topics=groups.get(name);
    if(!topics.has(point))topics.set(point,[]);
    topics.get(point).push(item);
  }
  return [...groups].sort(([a],[b])=>(a||'待分类').localeCompare(b||'待分类','zh'));
}

function groupHeading(tag,title,count){
  return `<div class="group-heading"><${tag}>${esc(title)}</${tag}><span class="group-count" aria-label="${count} 道题">${count}</span></div>`;
}

function categoryHeading(name,topics){
  const count=[...topics.values()].reduce((sum,rows)=>sum+rows.length,0);
  return groupHeading('h3',name||'待分类',count);
}

function practiceHistoryList(errors){
  if(!errors.length)return '<p class="sub empty-book">暂无练习错题</p>';
  const open=practicePage().historyGroups;
  const practices=new Map(S.practices.filter(p=>p.subject===subj).map(p=>[p.id,p]));
  function historyCard(a){
    const x=practices.get(a.practiceId)?.items.find(x=>x.id===a.itemId);
    const answer=x?savedPracticeAnswer(x):'';
    return `<div class="card"><div class="sub">${esc(new Date(a.createdAt).toLocaleString('zh-CN',{hour12:false}))}</div>
      <div class="pre">${esc(x?.question||'题目内容已不可用')}</div>${answer?`<details><summary>参考答案</summary><div class="pre">${esc(answer)}</div></details>`:''}
      <div class="row card-actions"><button data-a="deletePracticeError" data-v="${esc(a.id)}">删除</button></div>
    </div>`;
  }
  function details(key,kind,heading,content){
    return `<details class="${kind}" data-history-group="${esc(key)}" ${open.has(key)?'open':''}>
      <summary>${heading}${DISCLOSURE_ICON}</summary>${content}
    </details>`;
  }
  return groupsByTopic(errors).map(([name,topics])=>{
    const content=[...topics].map(([point,rows])=>details(JSON.stringify([name,point]),'mistake-group',
      groupHeading('h4',point||'知识点待标注',rows.length),rows.map(historyCard).join(''))).join('');
    return details(JSON.stringify([name]),'mistake-category',categoryHeading(name,topics),content);
  }).join('');
}

function practiceRows(p){
  const marked=new Map(S.attempts.filter(a=>a.practiceId===p?.id&&a.itemId).map(a=>[a.itemId,a.correct]));
  return (p?.items||[]).map((item,i)=>({item,number:i+1,correct:marked.get(item.id)}));
}

async function savePracticeDetails(p,patches){
  if(!patches.length)return;
  if(PRACTICE_DEMO){
    const byId=new Map(patches.map(x=>[x.id,x]));
    p.items=p.items.map(item=>({...item,...byId.get(item.id)}));
  }else{
    await DB.savePracticeDetails(p.id,patches);
    await reload();
  }
}

function showPracticeReward(anchor,delta,below=false){
  if(!anchor)return;
  const {left,right,top,bottom,height}=anchor.getBoundingClientRect();
  const amount=Math.abs(delta),correction=!below&&amount===2;
  const x=scrollX+(below?(left+right)/2:left-8);
  const y=scrollY+(below?bottom+14:top+height/2);
  for(const [index,value] of (correction?[1,1]:[amount]).entries()){
    const reward=document.createElement('span');
    reward.className=`practice-reward ${delta>0?'correct':'incorrect'}${below?' centered':' beside'}`;
    reward.setAttribute('aria-hidden','true');
    reward.innerHTML=`${delta>0?'+':'−'}${value}${FISH_COOKIE_REST}`;
    reward.style.left=(x-(correction?index*6:0))+'px';
    reward.style.top=(y+(correction?(index*2-1)*8:0))+'px';
    if(index)reward.style.animationDelay='120ms';
    reward.addEventListener('animationend',()=>reward.remove(),{once:true});
    document.body.append(reward);
  }
}

async function record(itemId,correct){
  const state=practicePage(),p=latest(),x=p?.id===state.revealed&&p.items.find(x=>x.id===itemId);
  if(!x)throw new Error('这道练习题已不在当前练习中');
  const point=pointName(p.subject,x.point);
  const questionIds=x.questionIds||p.mistakeIds?.filter(id=>{
    const m=find(id);
    return m?.subject===p.subject&&m.point===point;
  });
  const delta=await DB.recordPracticeAttempt({id:p.id+'_'+x.id,practiceId:p.id,itemId,subject:p.subject,point,correct,
    ...(questionIds?.length?{questionIds}:{}),createdAt:new Date().toISOString()});
  state.feedback='';
  await reload();
  if(!isPracticeVisible(p.subject)){renderPet();return false}
  render();
  if(delta&&latest()?.id===p.id){
    const result=document.querySelector(`.practice-result[data-item="${CSS.escape(itemId)}"]`);
    showPracticeReward(result?.closest('.practice-mark'),delta);
  }
  return false;
}

async function feedCat(){
  if(S.fish<=pendingFeeds)return;
  pendingFeeds++;
  renderPet();
  if(feedingCat)return;
  feedingCat=true;
  const subject=subj,state=practicePage(subject);
  try{
    while(pendingFeeds>0){
      affectionBeforeFeed=S.affection;
      const fed=PRACTICE_DEMO?S.fish>0:await DB.feedCat();
      if(PRACTICE_DEMO){if(fed){S.fish--;S.affection+=5}}
      else await reload();
      pendingFeeds--;
      if(fed){
        renderPet();
        const cat=$('petTarget'),bite=$('petBiteFish');
        cat.dataset.feedAngle=String(Math.floor(Math.random()*3));
        void cat.offsetWidth;
        cat.classList.add('is-feeding');
        await Promise.allSettled(bite.getAnimations().map(animation=>animation.finished));
        cat.classList.remove('is-feeding');
      }else pendingFeeds=0;
      const gained=fed&&S.affection>affectionBeforeFeed;
      affectionBeforeFeed=null;
      renderPet();
      if(gained){
        const heart=$('affectionHeart');
        heart.classList.remove('is-glowing');
        void heart.offsetWidth;
        heart.classList.add('is-glowing');
      }
      state.feedback=fed?'好感度 +5':'小鱼干不足';
      const feedback=isPracticeVisible(subject)&&document.querySelector('.fish-feedback');
      if(feedback)feedback.textContent=state.feedback;
    }
  }catch(error){pendingFeeds=0;alert(error.message)}
  finally{
    affectionBeforeFeed=null;
    feedingCat=false;
    $('petTarget').classList.remove('is-feeding');
    renderPet();
  }
}

const picker=()=>`<div class="subject-picker" role="group" aria-label="科目">${Object.entries(SUBJECTS).map(([k,v])=>`<button aria-pressed="${k===subj}" data-a="subj" data-v="${k}"><span class="subject-shape" aria-hidden="true"></span>${v.name}</button>`).join('')}</div>`;
const field=(id,label,v,readOnly=false)=>`<label>${label}<input id="${id}" value="${esc(v)}" ${readOnly?'readonly':''}></label>`;
function levelPicker(name,value,questionId){
  const selected=mistakeLevel(value),field=questionId===undefined?'data-k="level"':`data-level="${esc(questionId)}"`;
  return `<div class="level-picker" role="radiogroup" aria-label="复习优先级" ${DEMO?'inert':''}>
    ${['low','normal','high'].map(level=>`<label class="level-choice">
      <input type="radio" id="${esc(name)}-${level}" name="${esc(name)}" value="${level}" ${field} aria-label="${MISTAKE_LEVELS[level]}" ${level===selected?'checked':''}>
      <span aria-hidden="true"></span>
    </label>`).join('')}
  </div>`;
}
function avatarContent({avatar,avatarFrame}){
  if(avatar===DEFAULT_PROFILE.avatar)return '<span class="avatar-cat"></span>';
  if(!isAvatarImage(avatar))return esc(avatar);
  if(!avatarFrame)return `<img src="${esc(avatar)}" alt="">`;
  const {x,y,width,height}=avatarFrame;
  return `<img class="avatar-positioned" src="${esc(avatar)}" alt="" style="width:${100/width}%;height:${100/height}%;left:${-100*x/width}%;top:${-100*y/height}%">`;
}
function useProfileAvatar(avatar){
  profileAvatarDraft=avatar;
  $('profileAvatarPreview').innerHTML=avatarContent(avatar);
}
function questionDiagrams(diagrams=[],draftIndex){
  return diagrams.length?`<div class="question-diagrams">${diagrams.map((src,index)=>`<figure><img src="${esc(src)}" alt="题目配图 ${index+1}" loading="lazy">${draftIndex===undefined?'':`<button data-a="removeDiagram" data-v="${draftIndex}:${index}" aria-label="移除配图 ${index+1}">移除</button>`}</figure>`).join('')}</div>`:'';
}
function questionPitfall(value){
  const text=typeof value==='string'?value.trim():'';
  return text?`<p class="pre question-pitfall"><strong>易错点</strong>${esc(text)}</p>`:'';
}
function mistakeStatus(progress){
  if(!progress?.practiced)return '';
  const {mastered}=progress;
  const icon=mastered?'m5 12 4 4L19 6':'M20 7v5h-5M4 17v-5h5m11 0A8 8 0 0 0 6.3 6.3L4 9m0 3a8 8 0 0 0 13.7 5.7L20 15';
  return `<span class="mistake-status ${mastered?'pass':'retry'}" role="img" aria-label="${mastered?'已掌握':'还需练习'}">
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icon}"/></svg>${mastered?'PASS':'RETRY'}
  </span>`;
}
const item=(m,progress)=>`<div class="card mistake-card">
<div class="mistake-card-heading">
  ${levelPicker('level-'+m.id,m.level,m.id)}
  <div class="mistake-card-status">
    ${mistakeStatus(progress)}
    <button type="button" class="mistake-icon-button star-button" aria-label="标星" aria-pressed="${m.starred}" title="${m.starred?'取消标星':'标星'}" data-a="star" data-v="${esc(m.id)}" ${DEMO?'inert':''}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9L12 3Z"/></svg>
    </button>
  </div>
</div>
<div class="mistake-card-body">
  <div class="pre">${esc(m.question)}</div>
  ${questionDiagrams(m.diagrams)}
  ${m.tags.length?`<ul class="topic-tags" aria-label="题目标签">${m.tags.map(tag=>`<li>${esc(tag)}</li>`).join('')}</ul>`:''}
  ${questionPitfall(m.pitfall)}
  <button type="button" class="mistake-icon-button" aria-label="删除错题" title="删除错题" data-a="del" data-v="${esc(m.id)}" ${DEMO?'inert':''}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>
  </button>
</div></div>`;

function mountMistakeGroups(root,mistakes,previous){
  root.dataset.subject=subj;
  const prior=previous?.dataset.subject===subj?previous:null;
  const open=new Set(Array.from(prior?.querySelectorAll('details[open][data-fold]')??[],group=>group.dataset.fold));
  const counts=new Map(Array.from(prior?.querySelectorAll('[data-page]')??[],list=>[list.dataset.page,Number(list.dataset.count)]));
  const {byQuestion}=practiceProgress(subj,S.mistakes,S.attempts);

  const groupBatch=10,questionBatch=12,margin=120,loaders=new WeakMap();
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting&&root.isConnected&&root.contains(entry.target)&&entry.target.getBoundingClientRect().top<=innerHeight+margin){
        loaders.get(entry.target)?.();
      }
    }
  },{rootMargin:`0px 0px ${margin}px 0px`}):null;
  mistakeObserver=observer;

  function mountPages(parent,key,rows,size,makeNode){
    const list=document.createElement('div'),more=document.createElement('button');
    list.dataset.page=key;
    more.type='button';more.className='mistake-more';more.textContent='加载更多';
    list.append(more);parent.append(list);
    let count=0;

    function appendPage(amount){
      observer?.unobserve(more);
      const batch=rows.slice(count,count+amount);
      const content=document.createDocumentFragment();
      for(const row of batch)content.append(makeNode(row));
      more.before(content);
      count+=batch.length;
      list.dataset.count=count;
      if(count<rows.length)observer?.observe(more);
      else more.remove();
    }

    const next=()=>appendPage(size);
    loaders.set(more,next);
    more.addEventListener('click',next);
    appendPage(counts.get(key)||size);
  }

  function makeGroup(className,heading,key,collapsible,mountChildren){
    const group=document.createElement(collapsible?'details':'section');
    group.className=className;
    if(!collapsible){
      group.innerHTML=heading;mountChildren(group);
      return group;
    }
    group.dataset.fold=key;
    const summary=document.createElement('summary');
    summary.innerHTML=heading+DISCLOSURE_ICON;group.append(summary);
    if(open.has(key)){
      group.open=true;mountChildren(group);
    }else{
      group.addEventListener('toggle',function mountOnOpen(){
        if(!group.open)return;
        group.removeEventListener('toggle',mountOnOpen);
        mountChildren(group);
      });
    }
    return group;
  }

  const categories=groupsByTopic(mistakes);
  const cardTemplate=document.createElement('template');
  mountPages(root,'categories',categories,groupBatch,([categoryName,topics])=>{
    const categoryKey=JSON.stringify([categoryName]);
    return makeGroup('mistake-category',categoryHeading(categoryName,topics),categoryKey,!!categoryName,section=>{
      mountPages(section,categoryKey,[...topics],groupBatch,([point,items])=>{
        const pointKey=JSON.stringify([categoryName,point]);
        return makeGroup('mistake-group',groupHeading('h4',point||'知识点待标注',items.length),pointKey,!!point,group=>{
          mountPages(group,pointKey,items,questionBatch,m=>{
            cardTemplate.innerHTML=item(m,byQuestion.get(m.id));
            return cardTemplate.content.firstElementChild;
          });
        });
      });
    });
  });
}

function loadBookDemo(){
  S.categories=new Map();
  function add(categoryName,point,question){
    const i=S.mistakes.length;
    S.mistakes.push({id:'book-demo-'+i,subject:'math',point,question,tags:[],level:'normal',starred:false,
      createdAt:new Date(Date.UTC(2026,0,2,0,-i)).toISOString()});
    S.categories.set(topicKey('math',point),categoryName);
  }
  const geometry='01 图形与几何';
  for(let i=0;i<42;i++)add(geometry,'圆环面积',`外圆半径为 ${12+i} 厘米，内圆半径为 ${3+i%5} 厘米。求圆环的面积。`);
  for(let i=1;i<44;i++)add(geometry,`几何知识点 ${i}`,`一个长方形长 ${i+5} 厘米，宽 4 厘米。求它的面积。`);
  for(let i=2;i<=40;i++)add(`综合练习 ${String(i).padStart(2,'0')}`,`计算题 ${i}`,`计算 ${i*12} ÷ 6。`);
}

function settlementDemoItems(mistakes,history=new Map()){
  const previous=latest()?.items||[];
  return mistakes.map(m=>{
    const index=Number(m.id.slice('settlement-demo-'.length));
    const base=DEMO_QUESTIONS[index];
    const variant=DEMO_VARIANTS[index];
    const choices=previous.some(item=>item.question===base.q)?[variant,base]:[base,variant];
    const next=choices.find(({q})=>!history.has(practiceQuestionKey(q)));
    if(!next)return null;
    const {q,answer,process}=next;
    return {id:uid(),question:q,point:m.point,questionIds:[m.id],shortAnswer:answer,process};
  }).filter(Boolean);
}

async function loadSettlementDemo(){
  await DB.open('cuoti-settlement-demo-'+uid());
  const createdAt=new Date().toISOString();
  const sources=['小数与分数','折扣','长方形面积','分数加减'].map((point,i)=>({
    id:'settlement-demo-'+i,subject:'math',point,level:i===1?'high':'normal',category:'示例原题'
  }));
  await DB.put({
    questions:sources.map((m,i)=>({id:m.id,text:'示例原题 · '+DEMO_QUESTIONS[i].q,createdAt})),
    analyses:sources,
    practices:[{id:uid(),subject:'math',createdAt,mistakeIds:sources.map(m=>m.id),items:settlementDemoItems(sources)}]
  });
  await reload();
  tab='practice';
  practicePage().view='questions';
  render();
}

function settlementDemoStatus(){
  const {byQuestion}=practiceProgress(subj,S.mistakes,S.attempts);
  return `<section class="card settlement-demo-status" aria-label="示例原题状态"><h3>原题状态</h3>
    <ul>${mine().map(m=>`<li>${esc(m.point)} ${mistakeStatus(byQuestion.get(m.id))||'<span class="sub">待练习</span>'}</li>`).join('')}</ul></section>`;
}

function practiceMarkIcon(correct){
  return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${correct?'m5 12.5 4.2 4.5L19.5 7':'m6.8 6.8 10.4 10.4m0-10.4L6.8 17.2'}"/></svg>`;
}

function practiceMarks(id,correct){
  return `<span class="row practice-mark">${[true,false].map(value=>
    `<button type="button" class="practice-icon-button practice-mark-icon ${value?'correct':'incorrect'}${correct===value?' practice-result':''}" data-a="${value?'right':'wrong'}" data-v="${esc(id)}" data-item="${esc(id)}" aria-pressed="${correct===value}" aria-label="${value?'做对了':'做错了'}">${practiceMarkIcon(value)}</button>`).join('')}</span>`;
}

function demoMistakeStatuses(){
  const examples=[
    {question:'一根彩带长 2.4 米，平均剪成 6 段。每段长多少米？',level:'low'},
    {question:'一个正方形的周长是 36 厘米，它的面积是多少平方厘米？',level:'high',status:{practiced:true,mastered:true}},
    {question:'一个圆环的外径是 12 厘米，内径是 8 厘米。这个圆环的面积是多少？',level:'normal',status:{practiced:true,mastered:false}}
  ];
  return `<section class="mistake-status-demo" aria-labelledby="statusDemoTitle">
    <h2 id="statusDemoTitle" class="view-heading">错题状态示例</h2>
    ${examples.map(({status,...m},index)=>item({id:'status-demo-'+index,tags:[],starred:false,...m},status)).join('')}
  </section>`;
}

const reviewText=value=>value.trim()||'题干待核对';

function reviewCard(q,i){return `<article class="card" data-n="${i}">
  <label class="review-select">
    <input type="checkbox" data-k="keep" aria-label="保存第 ${i+1} 题" ${q.keep?'checked':''}>
    <span class="question-number">${i+1}.</span><span class="pre review-question-text">${esc(reviewText(q.question))}</span>
  </label>
  ${q.dupOf?`<div class="sub">疑似重复，保存后记为再次做错。已有题目：${esc(find(q.dupOf)?.question)}</div><label class="row check-row"><input type="checkbox" data-k="isNew" ${q.isNew?'checked':''}> 保存为新题</label>`:''}
  ${questionPitfall(q.pitfall)}
  <details class="review-details"><summary>核对详情</summary>
    <label>科目<select data-k="subject"><option value="">其他科目（暂未开通）</option>${Object.entries(SUBJECTS).map(([k,v])=>`<option value="${k}" ${k===q.subject?'selected':''}>${v.name}</option>`).join('')}</select></label>
    <label>大类<input data-k="category" value="${esc(q.category)}"></label>
    <label>题目<textarea data-k="question">${esc(q.question)}</textarea></label>
    ${questionDiagrams(q.diagrams,i)}
    <div class="review-fields"><label>知识点<input data-k="point" value="${esc(q.point)}"></label><label>标签（用逗号分开）<input data-k="tagText" value="${esc(q.tagText)}"></label></div>
    ${levelPicker('draft-level-'+i,q.level)}
  </details></article>`}

function review(){return `<div class="review-layout">
  <div class="review-intro"><h2>已识别 ${draft.items.length} 题</h2><div class="sub">取消勾选不保存的题。${draft.dedupFailed?'查重未完成，请检查重复题。':''}</div></div>
  <details class="review-photo"><summary>查看原图</summary><img class="q" src="${esc(draft.preview)}" alt="待核对的照片"></details>
  <section class="review-editor" aria-label="核对识别结果">
    ${draft.items.map(reviewCard).join('')}
    <div class="row review-actions"><button class="p" data-a="keepAll">保存勾选的题</button><button data-a="drop">放弃</button></div>
  </section></div>`}

const views={
profile(){const p=S.profile;
  return `<section class="card profile-card"><div class="profile-heading">
    <label class="profile-avatar-picker" title="更换头像"><input id="profileAvatarFile" type="file" accept="${AVATAR_ACCEPT}" aria-label="更换头像"><span class="avatar avatar-large" id="profileAvatarPreview" aria-hidden="true">${avatarContent(profileAvatarDraft)}</span></label>
    <div><h2>帐号资料</h2><div class="sub">帐号 ${esc(p.id)}</div></div></div>
  <label class="profile-nickname"><span>昵称</span><input id="nickname" maxlength="24" value="${esc(p.nickname)}"></label>
  <div class="row profile-actions">
    <span id="profileStatus" class="sub" role="status"></span>
    <div class="row profile-buttons"><button class="p" data-a="saveProfile">保存</button><button data-a="closeProfile">返回</button></div>
  </div></section>`},
book(mistakes=mine()){
  if(BOOK_DEMO)return `<h2 class="view-heading">错题本分页示例</h2><p class="sub">共 40 个大类。展开「01 图形与几何」下的「圆环面积」，可以查看 42 道示例题的分批加载效果。</p><div id="mistakeGroups"></div>`;
  if(draft)return review();
  return `${SETTLEMENT_DEMO?'':`<div class="row scan-card">
    <button type="button" class="scan-camera-button" data-a="openCamera" ${scanning?'disabled':''}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h3l1.5-2h7L17 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/></svg>
      添加错题
    </button>
    <input type="file" id="scan-camera" accept="image/*" capture="environment" hidden ${scanning?'disabled':''}>
    <input type="file" id="scan" accept="image/*" hidden ${scanning?'disabled':''}>
    <span class="sub scan-status" role="status">${scanning?'识别中…':''}</span>
  </div>`}
  <section aria-label="已保存的错题"><div class="row subject-tools">${picker()}${mistakes.length&&!SETTLEMENT_DEMO?`<button type="button" class="tidy-button" data-a="tidy" aria-label="整理分类">
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h5v5H3zm9 0h5v5h-5zM3 12h5v5H3zm9 0h5v5h-5z"/></svg>整理</button>`:''}</div>
    ${mistakes.length?'<div id="mistakeGroups"></div>':'<p class="sub empty-book">暂无错题</p>'}</section>`;
},
practice(){
  const {view,harder,generating,revealed:revealedId,openProcesses,feedback}=practicePage();
  const recent=latest(),p=!generating&&(PRACTICE_DEMO||view==='questions')?recent:null;
  const attempts=practiceAttempts(),hasMistakes=mine().length>0;
  const subjects=`<div class="practice-subject-tools">${picker()}</div>`;
  if(!PRACTICE_DEMO&&!hasMistakes&&!recent&&!attempts.length&&!generating)
    return subjects+'<p class="sub empty-book">暂无错题</p>';
  const {list}=practicePlan(subj,S.mistakes,S.attempts);
  const historyOpen=view==='history';
  const visible=practiceRows(p),revealed=!!p&&revealedId===p.id;
  const pending=attempts.filter(a=>a.pendingSettlement).length;
  const settleLabel=pending?`结算练习，待结算 ${pending} 道`:'结算练习';
  const action=list.length||recent||generating?`
    <button type="button" class="practice-start-button" data-a="openPractice" ${generating?'disabled':''}><span>出题</span></button>
    <button id="practiceHarder" class="practice-difficulty" type="button" role="switch" aria-checked="${harder}" data-a="togglePracticeDifficulty" ${generating?'disabled':''}>
      <img class="practice-difficulty-cat" src="challenge-cat.png?v=3" width="58" height="42" alt="">挑战
    </button>`:
    `<p class="sub">${hasMistakes?'知识点已全部掌握':'暂无错题'}</p>`;
  const refresh=!PRACTICE_DEMO&&p&&list.length?`<div class="row practice-refresh"><button type="button" class="practice-icon-button" data-a="gen" aria-label="换一组">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10a8 8 0 0 0-13.7-4.7L4 8m0-4v4h4m-4 6a8 8 0 0 0 13.7 4.7L20 16m0 4v-4h-4"/></svg>
  </button></div>`:'';
  const errors=practiceErrors(attempts),correctCount=attempts.length-errors.length;
  const controls=PRACTICE_DEMO?'':subjects+`<div class="card"><div class="row practice-controls"><div class="row practice-actions">${action}
    <button type="button" class="practice-settle-button" data-a="settlePractice" title="${settleLabel}" aria-label="${settleLabel}" ${pending?'':'disabled'}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m8.5 14 2.5 2.5 4.5-5"/></svg>
    </button></div>
    <button id="practiceHistoryToggle" class="practice-history-toggle" data-a="openPracticeHistory" ${historyOpen?'aria-current="true"':''} aria-controls="practiceErrorList" aria-label="查看错题，正确 ${correctCount} 题，错误 ${errors.length} 题">查看错题 <span class="practice-history-count"><span class="practice-history-correct">${correctCount}</span>/<span class="practice-history-wrong">${errors.length}</span></span></button>
    </div><p class="fish-feedback" role="status">${esc(feedback)}</p></div>
    <section id="practiceErrorList" class="practice-error-list" data-subject="${esc(subj)}" aria-label="练习错题" ${historyOpen?'':'hidden'}>${historyOpen?practiceHistoryList(errors):''}</section>`;
  const questions=visible.map(({item:x,number})=>{
    const open=revealed&&openProcesses.has(x.id);
    return `<article class="card practice-question"><div class="question-line"><span class="question-number">${number}.</span><div class="pre practice-prompt">${esc(promptOnly(x.question))}</div>${revealed?`<button type="button" class="practice-icon-button process-toggle" data-a="togglePracticeProcess" data-v="${esc(x.id)}" aria-expanded="${open}" aria-label="${open?'收起过程':'看过程'}">
      ${DISCLOSURE_ICON}</button>`:''}</div>
    ${open?`<div class="pre solution-detail">${esc(x.process)}</div>`:''}</article>`;
  }).join('');
  const answers=visible.length?`<section class="card practice-answers" id="practiceAnswers" aria-label="答案">
    <button type="button" class="practice-answer-toggle" id="practiceAnswersToggle" data-a="${revealed?'hidePracticeAnswers':'showPracticeAnswers'}" aria-label="${revealed?'收起答案':'看答案'}" aria-expanded="${revealed}" aria-controls="practiceAnswersContent">
      答案 ${DISCLOSURE_ICON}
    </button>
    <div id="practiceAnswersContent" ${revealed?'':'hidden'}>${revealed?`<dl class="answer-list">${visible.map(({item,number,correct})=>
      `<div><dt>${number}.</dt><dd><span>${esc(savedPracticeAnswer(item))}</span>${PRACTICE_DEMO?'':practiceMarks(item.id,correct)}</dd></div>`).join('')}</dl>`:''}</div>
  </section>`:'';
  const loading=generating&&view==='questions'?'<p class="sub empty-book" role="status">出题中…</p>':'';
  return (PRACTICE_DEMO?demoMistakeStatuses():controls)+(SETTLEMENT_DEMO?settlementDemoStatus():'')+refresh+loading+questions+answers;
},
set(){
  const c=AI.config,fixed=AI.isDeepSeek(c.base),preset=fixed?DEEPSEEK_BASE:c.base;
  const backup=GitBackup.destination()||{},fixedBackup=!!GitBackup.fixedDestination;
  return `<h2 class="view-heading">设置</h2><div class="settings-grid"><div class="card">
  <details class="settings-config"><summary>AI 接口</summary>
    <label>服务商<select id="preset"><option value="">自定义</option>${Object.entries(PROVIDERS).map(([url,name])=>`<option value="${url}" ${url===preset?'selected':''}>${name}</option>`).join('')}</select></label>
    ${field('base','接口地址',c.base)}${field('model','模型（识别照片需支持图片）',c.model,fixed)}
    <label>API Key（仅存此浏览器）<input id="key" type="password" autocomplete="off" value="${esc(c.key)}"></label>
  </details>
  <div class="row settings-actions"><button class="p" data-a="cfg">保存并测试</button><button data-a="clearKey">清除 API Key</button></div>
  <p id="aiStatus" class="sub settings-status" role="status"></p></div>
  <div class="card">
  <details class="settings-config"><summary>GitHub 备份</summary>
    <div class="backup-location">
      ${field('backupRepository',fixedBackup?'仓库':'仓库（所有者/仓库名）',backup.repository,fixedBackup)}
      ${field('backupBranch','分支',backup.branch,fixedBackup)}
      ${field('backupPath','文件路径',backup.path,fixedBackup)}
    </div>
    ${fixedBackup?'':`<div class="row settings-actions"><span id="backupLocationStatus" class="sub" role="status"></span><button data-a="saveBackupLocation">保存位置</button></div>`}
    <p class="sub">公开仓库的备份可公开读取。备份含分类、压缩后的头像整图和题目配图。</p>
    <div class="settings-token-row">
      <label for="githubToken"><span>GitHub 令牌</span><span class="settings-token-note">（仅存此浏览器）</span></label>
      <div class="row settings-token-buttons"><button data-a="saveToken">保存令牌</button><button data-a="clearToken">清除令牌</button></div>
    </div>
    <input id="githubToken" type="password" autocomplete="off" value="${esc(GitBackup.token())}">
    <p id="tokenStatus" class="sub settings-status" role="status"></p>
    <p class="sub">保存和恢复会合并记录，保留只在一边存在的数据。</p>
  </details>
  <div class="row settings-actions"><button class="p" data-a="backupToGitHub">备份到 GitHub</button><button data-a="restoreFromGitHub">从 GitHub 恢复</button></div>
  <p id="autoBackupStatus" class="sub settings-status" role="status">${esc(GitBackup.status())}</p>
  <p id="backupStatus" class="sub settings-status" role="status"></p></div></div>
  <p class="sub settings-version">版本 v${APP_VERSION}</p>`}
};
function updateAutoBackupStatus(){
  const status=$('autoBackupStatus');
  if(status)status.textContent=GitBackup.status();
}
function renderIdentity(){const p=S.profile;$('identity').innerHTML=DEMO?'<a class="demo-exit" href="./">返回错题本</a>':`<button class="identity-button" type="button" data-a="openProfile" aria-label="编辑主帐号资料"><span class="avatar" aria-hidden="true">${avatarContent(p)}</span><span class="identity-name">${esc(p.nickname)}</span></button>`}
function renderPet(){
  const dock=$('petDock');
  if(!$('fishTreat')){
    dock.innerHTML=`<div class="pet-handle" id="petDragHandle" tabindex="0" title="拖动小猫浮窗" aria-label="小猫浮窗，可拖动或用方向键移动">
        <div class="pet-target" id="petTarget"><div class="pet-head" role="img" aria-label="小黑猫"></div>
          <div class="pet-feeding-area" aria-hidden="true">${FISH_BITE_SHAPES}<div class="pet-feed-line">
            <div class="pet-bites"><div class="pet-bite-fish" id="petBiteFish">${FISH_COOKIE_REST}</div></div>
            <div class="pet-queue-row" id="petQueue"></div>
          </div></div>
        </div>
      </div>
      <div class="pet-stats">
        <div class="pet-meter pet-affection"><output id="affection" aria-label="好感度"></output><span class="pet-symbol" id="affectionHeart" aria-hidden="true"><svg width="19" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21 3.9 13C-1 8 5.7 1.4 10.4 6l1.6 1.6L13.6 6C18.3 1.4 25 8 20.1 13Z"/></svg></span></div>
        <div class="pet-meter fish-reward"><output id="fishBalance" aria-label="小鱼干余额"></output><span class="pet-symbol">
          <span class="fish-treat" id="fishTreat" role="img" aria-label="拖动鱼干到猫头喂食"><span class="fish-cookie" aria-hidden="true">${FISH_COOKIE}</span></span>
        </span></div>
        <div id="fishReset"></div>
      </div>`;
    bindFishFeeding($('fishTreat'),$('petTarget'),feedCat);
    positionPet=bindFloatingPet(dock,$('petDragHandle'));
  }
  const affection=String(affectionBeforeFeed??S.affection),output=$('affection');
  if(output.textContent!==affection)output.textContent=affection;
  const available=S.fish<0?S.fish:Math.max(0,S.fish-pendingFeeds);
  $('fishBalance').textContent=available;
  $('fishBalance').classList.toggle('fish-negative',S.fish<0);
  const treat=$('fishTreat');
  treat.setAttribute('aria-disabled',available<=0);
  treat.classList.toggle('is-last-fish',available===1);
  const queue=$('petQueue'),visible=Math.min(pendingFeeds,5);
  if(queue.childElementCount!==visible)queue.innerHTML=FISH_COOKIE_REST.repeat(visible);
  const reset=$('fishReset');
  if(S.fish<0&&!reset.firstChild)reset.innerHTML='<button data-a="clearFish" aria-label="清零小鱼干">清零</button>';
  else if(S.fish>=0&&reset.firstChild)reset.replaceChildren();
  positionPet();
}
function render(){
  const previous=$('mistakeGroups'),mistakes=tab==='book'&&!draft?mine():[];
  const history=$('practiceErrorList');
  if(history&&!history.hidden)practicePage(history.dataset.subject).historyGroups=new Set(
    Array.from(history.querySelectorAll('details[open][data-history-group]'),group=>group.dataset.historyGroup)
  );
  mistakeObserver?.disconnect();
  mistakeObserver=null;
  $('nav').innerHTML=DEMO&&!SETTLEMENT_DEMO?`<span class="demo-nav">${BOOK_DEMO?'错题本演示':'练习演示'}</span>`:Object.entries(TABS).map(([k,v])=>`<button class="${k===tab?'on':''}" data-a="tab" data-v="${k}" ${k===tab?'aria-current="page"':''}>${v}</button>`).join('');
  $('settingsToggle').hidden=DEMO||tab==='set';
  $('settingsBack').hidden=tab!=='set';
  renderIdentity();$('main').innerHTML=views[tab](mistakes);
  const listing=$('mistakeGroups');
  if(listing)mountMistakeGroups(listing,mistakes.sort((a,b)=>sortByNewest(a,b)||sortByLevel(a,b)),previous);
  if(!BOOK_DEMO)renderPet();
}

function updateModelField(){
  const base=$('base').value.trim(),model=$('model'),fixed=AI.isDeepSeek(base);
  $('preset').value=fixed?DEEPSEEK_BASE:Object.hasOwn(PROVIDERS,base)?base:'';
  if(fixed)model.value=DEEPSEEK_MODEL;
  else if(model.readOnly)model.value='';
  model.readOnly=fixed;
}

function revealSettingField(id){
  const field=$(id);
  field.closest('details').open=true;
  field.focus();
}

function revealReviewField(item,key){
  const details=document.querySelector(`.review-editor [data-n="${draft.items.indexOf(item)}"] .review-details`);
  details.open=true;
  details.querySelector(`[data-k="${key}"]`).focus();
}

// 压缩后的整页只用于识别和核对。
function photoPreview(image){
  const scale=Math.min(1,2200/Math.max(image.naturalWidth,image.naturalHeight));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const context=canvas.getContext('2d');
  context.fillStyle='#fff';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',.85);
}

// 返回 false 表示不需要重画界面
const acts={
openCamera(){openScanCamera();return false},
tab(v){
  if(v!=='set'){tab=v;return}
  settingsReturn={tab,scroll:scrollY};
  tab='set';render();scrollTo(0,0);
  $('settingsBack').focus({preventScroll:true});
  return false;
},
closeSettings(){
  tab=settingsReturn.tab;render();scrollTo(0,settingsReturn.scroll);
  $('settingsToggle').focus({preventScroll:true});
  return false;
},
subj(v){subj=v},
togglePracticeDifficulty(){
  const state=practicePage();
  state.harder=!state.harder;
  $('practiceHarder').setAttribute('aria-checked',state.harder);
  return false;
},
openPractice(){
  const state=practicePage();
  if(state.generating)return false;
  const recent=latest();
  if(!recent||(recent.harder===true)!==state.harder||state.view==='no-new-questions')return acts.gen();
  if(practiceRows(recent).every(({item,correct})=>item.answeredOnce||typeof correct==='boolean')&&
    practicePlan(subj,S.mistakes,S.attempts).list.length)return acts.gen();
  state.view='questions';
  state.feedback='';
},
async showPracticeAnswers(){
  const state=practicePage(),p=latest();
  if(!p)return false;
  const missing=practiceRows(p).filter(({item})=>!savedPracticeAnswer(item));
  if(missing.length){
    const patches=PRACTICE_DEMO?missing.map(({item,number})=>({id:item.id,shortAnswer:DEMO_QUESTIONS[number-1].answer})):
      await AI.practiceAnswers(SUBJECTS[p.subject],missing);
    await savePracticeDetails(p,patches);
  }
  if((!PRACTICE_DEMO&&state.view!=='questions')||latest(p.subject)?.id!==p.id)return false;
  state.revealed=p.id;state.openProcesses.clear();
  if(!isPracticeVisible(p.subject))return false;
  render();
  $('practiceAnswers')?.scrollIntoView({block:'nearest'});
  $('practiceAnswersToggle')?.focus({preventScroll:true});
  return false;
},
hidePracticeAnswers(){
  const state=practicePage();
  state.revealed='';state.openProcesses.clear();render();
  $('practiceAnswersToggle')?.focus({preventScroll:true});
  return false;
},
async togglePracticeProcess(id){
  const state=practicePage(),p=latest(),index=p?.items.findIndex(x=>x.id===id);
  if(p?.id!==state.revealed||index<0)return false;
  if(state.openProcesses.delete(id))return;
  const item=p.items[index];
  if(!item.process){
    const process=PRACTICE_DEMO?DEMO_QUESTIONS[index].process:await AI.practiceProcess(SUBJECTS[p.subject],item);
    await savePracticeDetails(p,[{id,process}]);
  }
  if((!PRACTICE_DEMO&&state.view!=='questions')||latest(p.subject)?.id!==p.id||state.revealed!==p.id)return false;
  state.openProcesses.add(id);
  if(!isPracticeVisible(p.subject))return false;
},
openPracticeHistory(){
  const state=practicePage();
  if(state.view==='history')return false;
  state.view='history';
  render();
  $('practiceHistoryToggle').focus({preventScroll:true});
  return false;
},
async settlePractice(){
  const subject=subj;
  const {bonus}=await DB.settlePractice(subject);
  await reload();
  if(!isPracticeVisible(subject)){if(bonus)renderPet();return false}
  render();
  if(bonus)showPracticeReward(document.querySelector('.practice-settle-button'),bonus,true);
  return false;
},
async clearFish(){
  const state=practicePage();
  const cleared=await DB.clearNegativeFish();
  state.feedback=cleared?'小鱼干已清零':'';
  await reload()
},
async deletePracticeError(id){
  if(!confirm('删除这次练习错题记录？'))return false;
  const subject=subj,state=practicePage(subject);
  await DB.deletePracticeError(id);state.feedback='';await reload();
  if(!isPracticeVisible(subject)){renderPet();return false}
},
openProfile:()=>{if(tab==='profile')return false;profileAvatarDraft=S.profile;profileReturn=tab;tab='profile'},
closeProfile:()=>{tab=profileReturn},
async saveProfile(){
  const nicknameField=$('nickname'),status=$('profileStatus'),nickname=nicknameField.value.trim();
  const {avatar,avatarFrame}=profileAvatarDraft;
  await DB.put({profiles:[{id:OWNER_ACCOUNT,nickname,avatar,avatarFrame,updatedAt:new Date().toISOString()}]});
  S.profile=await DB.get('profiles',OWNER_ACCOUNT);
  renderIdentity();
  if(status.isConnected){nicknameField.value=S.profile.nickname;status.textContent='资料已保存'}
  return false;
},
drop:()=>{if(!confirm('放弃这次识别结果？'))return false;draft=null},
removeDiagram(v){
  const [item,index]=v.split(':').map(Number);
  const question=draft?.items[item];
  if(!question)return false;
  question.diagrams.splice(index,1);
  document.querySelector(`.review-editor [data-n="${item}"] .question-diagrams`).outerHTML=questionDiagrams(question.diagrams,item);
  return false;
},
async keepAll(){const chosen=draft.items.filter(q=>q.keep);
  if(!chosen.length)throw new Error('请勾选要保存的题');
  const now=new Date().toISOString(),rows=[],repeats=[],known=knownClassifications(),batchCategories=new Map();
  for(const c of chosen){
    if(!c.subject){revealReviewField(c,'subject');throw new Error('请修改不支持的科目，或取消勾选')}
    const existing=!c.isNew&&find(c.dupOf);
    if(existing&&!existing.deletedAt)repeats.push(again(existing));
    else{
      useIntakeClassification(c,known,batchCategories);
      const missing=['question','category','point'].find(key=>!c[key].trim());
      if(missing){revealReviewField(c,missing);throw new Error('请填写勾选新题的题干、大类和知识点')}
      rows.push({c,id:uid()});
    }
  }
  await DB.put({attempts:repeats,questions:rows.map(({c,id})=>({id,text:c.question.trim(),diagrams:c.diagrams,studentAnswer:c.wrongAnswer.trim(),source:'photo',createdAt:now,deletedAt:null,history:[]})),
    analyses:rows.map(({c,id})=>analysis(id,{subject:c.subject,category:c.category.trim(),point:c.point.trim(),tags:cleanTags([...splitTags(c.tagText),...(c.formatTags??[])]),level:mistakeLevel(c.level),correctAnswer:c.correctAnswer.trim(),pitfall:c.pitfall,by:'ai',model:draft.model}))});
  subj=chosen[0].subject;draft=null;await reload();scrollTo(0,0);alert([rows.length?`新增 ${rows.length} 道题`:'',repeats.length?`记录 ${repeats.length} 道重复错题`:''].filter(Boolean).join('，'))},
async del(v){if(!confirm('删除这道错题？'))return false;
  await DB.put({questions:[{...await DB.get('questions',v),deletedAt:new Date().toISOString()}]});await reload()},
async star(v){
  const m=find(v);
  if(!m||starUpdates.has(v))return false;
  starUpdates.add(v);
  try{
    await DB.put({analyses:[{id:v,starred:!m.starred,updatedAt:new Date().toISOString()}]});
    await reload();
    const button=document.querySelector(`.star-button[data-v="${CSS.escape(v)}"]`);
    if(button){
      const starred=!!find(v)?.starred;
      button.setAttribute('aria-pressed',starred);
      button.title=starred?'取消标星':'标星';
    }
  }finally{starUpdates.delete(v)}
  return false;
},
async gen(){
  const s=subj,state=practicePage(s),model=AI.config.model,harder=state.harder;
  if(state.generating)return false;
  const {list,progress,limit}=practicePlan(s,S.mistakes,S.attempts);
  if(!list.length)throw new Error('这一科暂时没有待练习的错题');
  state.view='questions';
  state.generating=true;
  state.feedback='';
  render();
  try{
    const needsTags=list.some(m=>!m.point);
    const known=needsTags?knownPoints()[s]:[];
    const mastered=needsTags?[...progress.masteredPoints]:[];
    const history=answeredPracticeQuestions(s,S.practices,S.attempts);
    const sourcePoints=new Set(list.map(m=>m.point).filter(Boolean));
    const examples=[...history.values()].sort((a,b)=>Number(sourcePoints.has(pointName(s,b.point)))-Number(sourcePoints.has(pointName(s,a.point))))
      .slice(0,12).map(item=>promptOnly(item.question).slice(0,600));
    const {items,tagged}=SETTLEMENT_DEMO?{items:settlementDemoItems(list.slice(0,limit),history),tagged:[]}:
      await AI.makePractice(SUBJECTS[s],list,limit,known,mastered,harder,examples);
    if(practicePages.get(s)!==state)return false;
    const taggedPoints=new Map(tagged.map(t=>[t.id,pointName(s,t.point)]));
    const current=taggedPoints.size?S.mistakes.map(m=>taggedPoints.has(m.id)?{...m,point:taggedPoints.get(m.id)}:m):S.mistakes;
    const active=practiceProgress(s,current,S.attempts).byQuestion;
    const byId=new Map(current.map(m=>[m.id,m])),sources=new Map();
    for(const {id} of list){
      const m=byId.get(id);
      if(!m?.point||active.get(id)?.mastered!==false)continue;
      if(!sources.has(m.point))sources.set(m.point,[]);
      sources.get(m.point).push(id);
    }
    const order=new Map([...sources.keys()].map((point,index)=>[point,index]));
    const candidates=items.map(x=>({...x,point:pointName(s,x.point)}))
      .filter(x=>x.question&&sources.has(x.point))
      .sort((a,b)=>order.get(a.point)-order.get(b.point));
    const kept=freshPracticeItems(s,candidates,current,answeredPracticeQuestions(s,S.practices,S.attempts))
      .slice(0,limit)
      .map(x=>({...x,questionIds:sources.get(x.point)}));
    const updates=[...taggedPoints].map(([id,point])=>({id,point,by:'ai',model,updatedAt:new Date().toISOString()}));
    if(!kept.length){
      if(updates.length)await DB.put({analyses:updates});
      await reload();
      if(state.view==='questions')state.view='no-new-questions';
      state.feedback=candidates.length?'这次生成的题和原题或已做题重复，请重新出题':'这次没有合适的新练习题';
      return false;
    }
    await DB.put({analyses:updates,practices:[{id:uid(),subject:s,createdAt:new Date().toISOString(),model,harder,mistakeIds:list.map(m=>m.id),items:kept}]});
    state.revealed='';state.openProcesses.clear();await reload();
    return false;
  }catch(error){
    state.feedback=error.message;
    return false;
  }finally{
    state.generating=false;
    if(isPracticeVisible(s))render();
  }
},
async tidy(){
  const s=subj,examples=new Map();
  for(const m of mine()){
    if(!m.point)continue;
    if(!examples.has(m.point))examples.set(m.point,[]);
    const group=examples.get(m.point);
    if(group.length>=2)continue;
    const q=(m.question??'').trim();
    group.push({question:q.length<=400?q:q.slice(0,180)+'…'+q.slice(-200),pitfall:m.pitfall||undefined});
  }
  const points=new Set([...examples.keys(),...S.attempts.filter(a=>a.subject===s&&a.point).map(a=>a.point)]);
  if(!points.size)throw new Error('还没有可整理的知识点');
  const topics=[...points].map(point=>({point,category:category(s,point),examples:examples.get(point)??[]}));
  const items=await AI.classify(SUBJECTS[s],topics);
  const merges=items.filter(x=>x.from!==x.to);
  const changes=items.filter(x=>x.from!==x.to||category(s,x.from)!==x.category);
  if(!changes.length){alert('分类无需调整');return false}
  if(!confirm('更新以下分类？\n'+changes.map(x=>(knowledgeLabel(s,x.from)||'待标注考点')+' → '+x.category+' / '+x.to).join('\n')))return false;
  const old=S.tax[s]||{alias:{},category:{}},map=Object.fromEntries(items.map(x=>[x.from,x.to]));
  const alias=Object.fromEntries(Object.entries(old.alias).map(([k,v])=>[k,map[v]||v]));
  for(const x of merges)alias[x.from]=x.to;
  await DB.put({taxonomy:[{subject:s,alias,category:{...old.category,...Object.fromEntries(items.map(x=>[x.to,x.category]))},model:AI.config.model,updatedAt:new Date().toISOString()}]});await reload()},
right:v=>record(v,true),wrong:v=>record(v,false),
async cfg(){const c={base:$('base').value.trim(),model:$('model').value.trim(),key:$('key').value.trim()};
  $('aiStatus').textContent='';
  const missing=Object.keys(c).find(key=>!c[key]);
  if(missing){revealSettingField(missing);throw new Error('请填写接口地址、模型和 API Key')}
  if(!c.base.startsWith('https://')){revealSettingField('base');throw new Error('接口地址要以 https:// 开头')}
  AI.save(c);await AI.chat('只回复：好');alert('连接成功');return false},
clearKey(){AI.save({...AI.config,key:''});$('key').value='';$('aiStatus').textContent='已清除 API Key';return false},
saveBackupLocation(){
  const repository=$('backupRepository'),branch=$('backupBranch'),path=$('backupPath');
  const saved=GitBackup.saveDestination({repository:repository.value,branch:branch.value,path:path.value});
  repository.value=saved.repository;branch.value=saved.branch;path.value=saved.path;
  $('backupLocationStatus').textContent='已保存到当前帐号';
  return false;
},
saveToken(){const token=$('githubToken').value.trim();
  if(!token.startsWith('github_pat_'))throw new Error('请输入 GitHub 细粒度令牌（以 github_pat_ 开头）');
  GitBackup.saveToken(token);$('githubToken').value=token;$('tokenStatus').textContent='已保存在当前浏览器';return false},
clearToken(){GitBackup.clearToken();$('githubToken').value='';$('tokenStatus').textContent='已从当前浏览器清除';return false},
async backupToGitHub(){const status=$('backupStatus');
  if(!GitBackup.destination())revealSettingField('backupRepository');
  else if(!GitBackup.token())revealSettingField('githubToken');
  await GitBackup.save();status.textContent='已合并备份到 GitHub';return false},
async restoreFromGitHub(){const status=$('backupStatus');
  if(!GitBackup.destination())revealSettingField('backupRepository');
  const backup=await GitBackup.load();
  await DB.restore(backup);await reload();
  renderIdentity();renderPet();status.textContent='已从 GitHub 合并到本地';return false}
};

document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const subject=tab==='practice'?subj:null;
  const action=b.dataset.a,lockButton=action!=='star';
  const label=b.childElementCount?null:b.textContent;
  if(lockButton)b.disabled=true;
  if(label!==null)b.textContent='处理中…';
  try{if(await acts[action](b.dataset.v)!==false)render()}
  catch(error){
    if(subject&&!isPracticeVisible(subject))practicePage(subject).feedback=error.message;
    else alert(error.message);
  }
  finally{if(lockButton)b.disabled=false;if(label!==null)b.textContent=label}
});
document.addEventListener('input',e=>{
  const t=e.target,k=t.dataset.k;
  if(k&&draft){
    const card=t.closest('[data-n]');
    draft.items[card.dataset.n][k]=t.type==='checkbox'?t.checked:t.value;
    if(k==='question')card.querySelector('.review-question-text').textContent=reviewText(t.value);
  }
  if(t.id==='base')updateModelField();
});
async function scanPhoto(file){
  const panel=document.querySelector('.scan-card');
  if(scanning||!panel)return;
  scanning=true;
  panel.querySelectorAll('input[type=file],.scan-camera-button').forEach(control=>{control.disabled=true});
  panel.querySelector('[role=status]').textContent='识别中…';
  try{await recognize(file)}catch(x){alert(x.message)}finally{scanning=false}
  if(tab==='book'){
    render();
    if(draft)scrollTo(0,0);
  }
}

document.addEventListener('change',async e=>{const t=e.target;
  if((t.id==='scan-camera'||t.id==='scan')&&t.files[0]){
    await scanPhoto(t.files[0]);
    return
  }
  if(t.id==='preset'&&t.value){$('base').value=t.value;updateModelField()}
  if(t.id==='profileAvatarFile'&&t.files[0]){
    const file=t.files[0],status=$('profileStatus');
    const save=document.querySelector('[data-a="saveProfile"]');
    t.value='';t.disabled=save.disabled=true;
    status.textContent='读取图片…';
    try{
      const avatar=await cropAvatar(file,t);
      if(t.isConnected){
        if(avatar)useProfileAvatar(avatar);
        status.textContent=avatar?'头像已调整，点保存':'';
      }
    }catch(error){status.textContent=error.message}
    finally{
      t.disabled=save.disabled=false;
      if(t.isConnected)t.focus();
    }
    return;
  }
  if(t.dataset.level){
    try{
      await DB.put({analyses:[{id:t.dataset.level,level:mistakeLevel(t.value),updatedAt:new Date().toISOString()}]});
      await reload();
      const focused=t===document.activeElement;
      render();
      if(focused)$(t.id)?.focus();
    }catch(x){alert(x.message)}
  }
});

if(BOOK_DEMO){
  loadBookDemo();
  render();
}else if(PRACTICE_DEMO){
  tab='practice';
  S.fish=8;
  S.practices=[{id:'demo',subject:'math',createdAt:'2026-01-01T00:00:00.000Z',items:DEMO_QUESTIONS.map(({q},i)=>({id:'demo-'+(i+1),question:q,point:''}))}];
  render();
}else if(SETTLEMENT_DEMO){
  loadSettlementDemo().catch(error=>{console.error(error);alert('无法打开练习结算示例')});
}else{
  localStorage.removeItem('cuoti.backupPassword'); // 清除早期预览版留下的密码
  migrateAccountSetting('githubToken','cuoti.githubToken');
  AI.load();
  DB.open().then(async()=>{
    try{
      await reload();
      DB.onChange=GitBackup.queue;
      GitBackup.startAuto(updateAutoBackupStatus);
      render();
      navigator.storage?.persist?.();
    }
    catch(error){console.error(error);alert('无法显示本地错题本，请刷新页面')}
  },error=>{console.error(error);alert('无法打开本地数据库')});
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
}
