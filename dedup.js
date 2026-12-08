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
