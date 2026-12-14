// 查重：先在本机按文字相似度粗筛，只把疑似重复的交给 AI 判断
const norm=t=>String(t).toLowerCase().replace(/[\s\p{P}]/gu,'');
const grams=t=>{const s=norm(t),g=new Set();for(let i=0;i<s.length-1;i++)g.add(s.slice(i,i+2));return g};
function similarity(a,b){const x=grams(a),y=grams(b);if(!x.size||!y.size)return norm(a)&&norm(a)===norm(b)?1:0;let n=0;for(const g of x)if(y.has(g))n++;return 2*n/(x.size+y.size)}
// 给每道新题标上 dupOf（已有错题的 id）
async function findDuplicates(items,existing){
  const ask=[];
  items.forEach((q,i)=>{
    q.dupOf='';
    const near=existing.filter(m=>!m.deletedAt&&m.subject===q.subject&&m.question)
      .map(m=>({m,s:similarity(q.question,m.question)})).filter(x=>x.s>.5).sort((a,b)=>b.s-a.s).slice(0,3);
    if(!near.length)return;
    if(norm(near[0].m.question)===norm(q.question))q.dupOf=near[0].m.id;
    else ask.push({i,q,near:near.map(x=>x.m)});
  });
  if(ask.length)for(const {n,same} of await AI.judgeSame(ask)){const a=ask[n-1],m=a?.near[same-1];if(m)a.q.dupOf=m.id}
}

function practiceQuestionKey(question){
  return promptOnly(question).normalize('NFC').replace(/[！-～]/gu,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0))
    .replace(/^(?:第\s*\d+\s*题\s*[:、.]?\s*|\d+(?:[)、]\s*|\.\s+))/u,'')
    .replace(/^(?:请)?(计算|化简|解方程)\s*:?\s*/u,'$1')
    .replace(/[−–]/gu,'-').replace(/[。!?]+$/u,'').replace(/\s+/gu,'');
}

function answeredPracticeQuestions(subject,practices,attempts){
  const marked=new Map(),history=new Map();
  for(const a of attempts){
    if(a.subject!==subject||!a.practiceId||!a.itemId||typeof a.correct!=='boolean')continue;
    if(!marked.has(a.practiceId))marked.set(a.practiceId,new Set());
    marked.get(a.practiceId).add(a.itemId);
  }
  for(const p of practices.filter(p=>p.subject===subject).sort(sortByNewest)){
    for(const item of p.items||[]){
      if(!item.answeredOnce&&!marked.get(p.id)?.has(item.id))continue;
      const key=practiceQuestionKey(item.question);
      if(key&&!history.has(key))history.set(key,item);
    }
  }
  return history;
}

function freshPracticeItems(subject,items,mistakes,history){
  const originals=mistakes.filter(m=>m.subject===subject).map(m=>practiceQuestionKey(m.question)).filter(Boolean);
  const seen=new Set([...history.keys(),...originals]);
  const numberPattern=key=>key.replace(/\d+(?:\.\d+)?/g,'#');
  const sourcePatterns=new Set(subject==='math'?originals.map(numberPattern):[]);
  return items.filter(item=>{
    const key=practiceQuestionKey(item.question);
    if(!key||seen.has(key)||sourcePatterns.has(numberPattern(key)))return false;
    seen.add(key);
    return true;
  });
}
