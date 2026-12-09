// 练习结果按科目和知识点汇总，等级只属于原题。
const MISTAKE_LEVELS={high:'重点',normal:'普通',low:'低优先'};
const levelRank=Object.keys(MISTAKE_LEVELS);
const mistakeLevel=level=>Object.hasOwn(MISTAKE_LEVELS,level)?level:'normal';

function pointProgress(subject,mistakes,attempts){
  const events=[
    ...mistakes.filter(m=>m.subject===subject&&!m.deletedAt&&m.point).map(m=>({point:m.point,correct:false,at:m.createdAt})),
    ...attempts.filter(a=>a.subject===subject&&a.point&&typeof a.correct==='boolean')
      .map(a=>({point:a.point,correct:a.correct,at:a.createdAt,practice:!!a.practiceId}))
  ].sort((a,b)=>a.at.localeCompare(b.at));
  const stats=new Map();
  for(const event of events){
    if(!stats.has(event.point))stats.set(event.point,{wrong:0,streak:0,practiced:false});
    const stat=stats.get(event.point);
    if(event.correct)stat.streak++;
    else{stat.wrong++;stat.streak=0}
    stat.practiced||=!!event.practice;
  }
  for(const stat of stats.values())stat.mastered=stat.streak>=SUBJECTS[subject].mastered;
  return stats;
}

function sortByLevel(a,b){return levelRank.indexOf(a.level)-levelRank.indexOf(b.level)}
function sortByNewest(a,b){return String(b.createdAt??'').localeCompare(String(a.createdAt??''))}

function practicePlan(subject,mistakes,attempts){
  const progress=pointProgress(subject,mistakes,attempts);
  const eligible=mistakes.filter(m=>m.subject===subject&&!m.deletedAt&&!progress.get(m.point)?.mastered);
  const score=m=>{const p=progress.get(m.point);return p?p.wrong/(1+p.streak):0};
  const list=eligible.sort((a,b)=>
    sortByNewest(a,b)||sortByLevel(a,b)||score(b)-score(a)
  ).slice(0,8);
  return {list,progress,limit:Math.min(5,list.length)};
}
