// 练习结果关联原题，知识点用于挑选同类题和兼容旧练习。
const MISTAKE_LEVELS={high:'重点',normal:'普通',low:'低优先'};
const levelRank=Object.keys(MISTAKE_LEVELS);
const mistakeLevel=level=>Object.hasOwn(MISTAKE_LEVELS,level)?level:'normal';

function answerAppliesToQuestion(answer,question){
  if(answer.subject!==question.subject||
    (answer.createdAt&&question.createdAt&&answer.createdAt<question.createdAt))return false;
  if(Array.isArray(answer.questionIds))return answer.questionIds.includes(question.id);
  if(answer.questionId)return answer.questionId===question.id;
  return !!question.point&&answer.point===question.point;
}

function practiceProgress(subject,mistakes,attempts){
  const originals=mistakes.filter(m=>m.subject===subject&&!m.deletedAt);
  const byId=new Map(originals.map(m=>[m.id,m])),byPoint=new Map(),byQuestion=new Map();
  for(const m of originals){
    if(m.point){
      if(!byPoint.has(m.point))byPoint.set(m.point,[]);
      byPoint.get(m.point).push(m);
    }
    byQuestion.set(m.id,{wrong:1,streak:0,practiced:false,mastered:false});
  }
  const answers=attempts.filter(a=>a.subject===subject)
    .map(a=>a.pendingSettlement?{...a,correct:a.settledCorrect}:a)
    .filter(a=>typeof a.correct==='boolean').sort((a,b)=>sortByNewest(b,a));
  for(const answer of answers){
    const related=Array.isArray(answer.questionIds)?[...new Set(answer.questionIds)].map(id=>byId.get(id)):
      answer.questionId?[byId.get(answer.questionId)]:byPoint.get(answer.point)||[];
    for(const m of related){
      if(!m||!answerAppliesToQuestion(answer,m))continue;
      const stat=byQuestion.get(m.id);
      if(answer.correct)stat.streak++;
      else{stat.wrong++;stat.streak=0}
      stat.practiced||=!!answer.practiceId;
    }
  }
  for(const m of originals){
    const stat=byQuestion.get(m.id);
    stat.mastered=stat.streak>=(m.level==='high'?2:1);
  }
  const masteredPoints=new Set([...byPoint].filter(([,items])=>items.every(m=>byQuestion.get(m.id).mastered)).map(([point])=>point));
  return {byQuestion,masteredPoints};
}

function sortByLevel(a,b){return levelRank.indexOf(a.level)-levelRank.indexOf(b.level)}
function sortByNewest(a,b){return String(b.createdAt??'').localeCompare(String(a.createdAt??''))}

function practicePlan(subject,mistakes,attempts){
  const progress=practiceProgress(subject,mistakes,attempts);
  const eligible=mistakes.filter(m=>progress.byQuestion.get(m.id)?.mastered===false);
  const score=m=>{const p=progress.byQuestion.get(m.id);return p.wrong/(1+p.streak)};
  const list=eligible.sort((a,b)=>
    sortByNewest(a,b)||sortByLevel(a,b)||score(b)-score(a)
  ).slice(0,8);
  return {list,progress,limit:Math.min(4,list.length)};
}
