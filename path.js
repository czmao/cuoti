// 学习路径：决定先补哪个知识点。想改规则只动这个文件
function weakPoints(subject,mistakes,attempts){
  const events=[
    ...mistakes.filter(m=>m.subject===subject&&!m.deletedAt&&m.tags?.[0]).map(m=>({point:m.tags[0],correct:false,at:m.createdAt})),
    ...attempts.filter(a=>a.subject===subject&&a.point).map(a=>({point:a.point,correct:a.correct,at:a.createdAt}))
  ].sort((a,b)=>a.at.localeCompare(b.at));
  const stat={};
  for(const e of events){const s=stat[e.point]||={point:e.point,wrong:0,streak:0};if(e.correct)s.streak++;else{s.wrong++;s.streak=0}}
  // 错得越多越优先，最近连续做对则降低
  return Object.values(stat).filter(s=>s.streak<SUBJECTS[subject].mastered).map(s=>({...s,score:s.wrong/(1+s.streak)})).sort((a,b)=>b.score-a.score);
}
