// AI 层：换接口或改提示词只动这个文件
const DEEPSEEK_BASE='https://api.deepseek.com';
const DEEPSEEK_MODEL='deepseek-flash';
const AI={
  config:{base:DEEPSEEK_BASE,model:DEEPSEEK_MODEL,key:''},
  isDeepSeek:base=>/^https:\/\/api\.deepseek\.com(?:\/v1)?\/*$/i.test(String(base).trim()),
  load(){
    try{Object.assign(AI.config,JSON.parse(localStorage.getItem('cfg')||'{}'))}catch(e){}
    if(AI.isDeepSeek(AI.config.base))AI.config.model=DEEPSEEK_MODEL;
  },
  save(c){
    AI.config={...c,model:AI.isDeepSeek(c.base)?DEEPSEEK_MODEL:c.model};
    localStorage.setItem('cfg',JSON.stringify(AI.config));
  },
  async chat(prompt,images=[]){
    const {base,model,key}=AI.config;
    if(!base||!model||!key)throw new Error('请先到“设置”里填写 AI 接口');
    const content=images.length?[{type:'text',text:prompt},...images.map(url=>({type:'image_url',image_url:{url}}))]:prompt;
    const r=await fetch(base.replace(/\/+$/,'')+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
      body:JSON.stringify({model,messages:[{role:'system',content:'你是耐心的小升初辅导老师。语言简单，面向六年级学生。严格按要求的格式回答。'},{role:'user',content}]})});
    if(!r.ok)throw new Error('接口返回 '+r.status+'：'+(await r.text()).slice(0,200));
    return (await r.json()).choices[0].message.content;
  },
  parse(text){try{return JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1))}catch(e){throw new Error('AI 返回的格式不对，请再试一次')}},
  async readPhoto(image,known){
    const guide=Object.entries(SUBJECTS).map(([k,v])=>`${k}=${v.name}（大类从 ${v.categories.join('、')} 中选；知识点${v.point}；已有知识点：${known[k].join('、')||'暂无'}）`).join('\n');
    const r=AI.parse(await AI.chat(`这是学生的试卷或作业照片，可能混有多个科目。逐题识别，不要合并。科目代码：\n${guide}\n其他科目用 other。原图不会随题保存。每道题的 question 要能单独读懂，抄完整题干、选项和必要的阅读材料，并用文字描述作答所需的图形、表格数据和标注。看不清的地方写[看不清]，不要猜。按题目内容填大类 category、具体知识点 point，以及 1 至 3 个简短标签 tags，供以后分析题型或考查能力。同一知识点尽量沿用已有名称。wrong 表示批改痕迹：打叉或扣分为 true，打勾为 false，没有批改为 null。wrongAnswer 只填照片上学生写的答案。\n只返回 JSON：{"questions":[{"subject":"math","question":"","wrongAnswer":"","correctAnswer":"","category":"图形与几何","point":"三角形面积","tags":["面积计算"],"wrong":true}]}`,[image]));
    if(!Array.isArray(r.questions)||!r.questions.length)throw new Error('没有识别到题目，请拍清楚一些再试');
    const str=v=>String(v??'').trim();
    return r.questions.map(q=>({subject:SUBJECTS.hasOwnProperty(q.subject)?q.subject:'',question:str(q.question),wrongAnswer:str(q.wrongAnswer),correctAnswer:str(q.correctAnswer),category:str(q.category),point:str(q.point),tags:Array.isArray(q.tags)?q.tags:[],keep:q.wrong!==false&&SUBJECTS.hasOwnProperty(q.subject)}));
  },
  async judgeSame(ask){
    const data=ask.map((a,n)=>({n:n+1,新题:a.q.question,已有:a.near.map((m,i)=>({编号:i+1,题目:m.question}))}));
    const r=AI.parse(await AI.chat(`判断每道新题是否和某道已有题是同一道题（只是抄写、标点或识别略有出入）。数字、条件、问法不同就不是同一道。${JSON.stringify(data)}\n只返回 JSON：{"results":[{"n":1,"same":0}]}，same 为已有题编号，没有则为 0`));
    return r.results||[];
  },
  async classify(subject,points){
    const r=AI.parse(await AI.chat(`整理${subject.name}的知识点名称：${JSON.stringify(points)}\n划分方式：${subject.point}。把意思相同的名称归并为其中一个（只归并确实相同的，不要把不同能力并在一起），并按题目内容为每个归并后的名称从 ${subject.categories.join('、')} 中选一个大类。\n只返回 JSON：{"items":[{"from":"原名称","to":"归并后名称","category":"大类"}]}，from 必须覆盖全部原名称`));
    return (r.items||[]).filter(x=>points.includes(x.from)&&x.to).map(x=>({from:x.from,to:String(x.to).trim(),category:String(x.category??'').trim()}));
  },
  async makePractice(subject,mistakes,focus,known,mastered){
    const data=mistakes.map((m,i)=>({序号:i+1,知识点:m.point,题目:m.question,错误答案:m.wrongAnswer,正确答案:m.correctAnswer}));
    const text=await AI.chat(`根据${subject.name}错题出 5 道同类型的新练习，难度适合小升初，只用纯文字能表达的题。本科出题要求：${subject.rule}。知识点划分方式：${subject.point}。优先考查：${focus.join('、')||'由你从错题判断'}。已掌握、不要出题的知识点：${mastered.join('、')||'暂无'}。给没有知识点的原错题标注知识点。同一知识点必须沿用已有名称：${known.join('、')||'暂无'}。每道练习的 point 必须与某道原错题已有或新标注的知识点完全一致。错题：${JSON.stringify(data)}\n只返回 JSON：{"items":[{"q":"题目","right":"参考答案和简短解析","point":"知识点"}],"tags":[{"n":错题序号,"point":"知识点"}]}`);
    const r=AI.parse(text);
    if(!r.items?.length)throw new Error('没有生成题目，请再试一次');
    const items=r.items.map(x=>({id:uid(),question:String(x.q??''),answer:String(x.right??''),point:String(x.point??'').trim()}));
    const tagged=(r.tags||[]).map(t=>({m:mistakes[t.n-1],point:String(t.point??'').trim()})).filter(t=>t.m&&t.point&&!t.m.point);
    return {items,tagged:tagged.map(t=>({id:t.m.id,point:t.point}))};
  }
};
