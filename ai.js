// AI 层：换接口或改提示词只动这个文件
const DEEPSEEK_BASE='https://api.deepseek.com';
const DEEPSEEK_MODEL='deepseek-flash';
const SOLUTION_HEADING=/(^|[。！？?!\n])\s*(?:#{1,6}\s+|\*{1,2})?(?:最终答案|参考答案|正确答案|答案|解答|解题过程|解析|步骤|解题提示|提示)(?:\*{1,2})?\s*[:：][\s\S]*$/u;
const promptOnly=value=>String(value??'').replace(SOLUTION_HEADING,'$1').trim();
function shortAnswerOnly(value){
  if(typeof value!=='string'&&typeof value!=='number')return '';
  const answer=String(value).trim().replace(/^(?:\*{1,2})?(?:最终答案|参考答案|正确答案|答案)(?:\*{1,2})?\s*[:：](?:\*{1,2})?\s*/u,'');
  return promptOnly(answer).split(/(?:[，,。；;]|[（(])\s*(?:因为|理由|解析|解题过程|计算过程)\s*[:：]?/u)[0].trim();
}

function savedPracticeAnswer(item){
  const stored=shortAnswerOnly(item.shortAnswer);
  if(stored)return stored;
  const old=String(item.answer??'').trim();
  // 旧版可能把答案和过程混在一起，只直接使用明确分开的答案。
  const labeled=old.match(/^(?:最终答案|参考答案|正确答案|答案)\s*[:：]\s*([^\r\n]+)/u)?.[1];
  if(labeled)return shortAnswerOnly(labeled);
  return /^(?:[A-D](?:[,，、 ]?[A-D])*|[-+−]?\d[\d.,/％%²³ \p{Script=Han}]{0,18})$/u.test(old)?old:'';
}
const AI={
  config:{base:DEEPSEEK_BASE,model:DEEPSEEK_MODEL,key:''},
  isDeepSeek:base=>/^https:\/\/api\.deepseek\.com(?:\/v1)?\/*$/i.test(String(base).trim()),
  load(){
    try{
      migrateAccountSetting('ai','cfg');
      Object.assign(AI.config,JSON.parse(localStorage.getItem(accountSettingKey('ai'))||'{}'));
    }catch(e){}
    if(AI.isDeepSeek(AI.config.base))AI.config.model=DEEPSEEK_MODEL;
  },
  save(c){
    AI.config={...c,model:AI.isDeepSeek(c.base)?DEEPSEEK_MODEL:c.model};
    localStorage.setItem(accountSettingKey('ai'),JSON.stringify(AI.config));
  },
  async chat(prompt,images=[]){
    const {base,model,key}=AI.config;
    if(!base||!model||!key)throw new Error('请在设置中填写接口地址、模型和 API Key');
    const content=images.length?[{type:'text',text:prompt},...images.map(url=>({type:'image_url',image_url:{url}}))]:prompt;
    const r=await fetch(base.replace(/\/+$/,'')+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
      body:JSON.stringify({model,messages:[{role:'system',content:'你是耐心的小升初辅导老师。语言简单，面向六年级学生。严格按要求的格式回答。'},{role:'user',content}]})});
    if(!r.ok)throw new Error('接口返回 '+r.status+'：'+(await r.text()).slice(0,200));
    return (await r.json()).choices[0].message.content;
  },
  parse(text){try{return JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1))}catch(e){throw new Error('结果格式有误，请重试')}},
  async readPhoto(image,known){
    const guide=Object.entries(SUBJECTS).map(([k,v])=>`${k}=${v.name}（大类从 ${v.categories.join('、')} 中选；知识点：${v.point}；现有分类：${JSON.stringify(known[k])}）`).join('\n');
    const r=AI.parse(await AI.chat(`这是学生的试卷或作业照片，可能混有多个科目。逐题识别，不要合并。科目代码：
${guide}
其他科目用 other。原图不会随题保存。每道题的 question 要能单独读懂，抄完整题干、选项和必要的阅读材料，并用文字描述作答所需的图形、表格数据和标注。题面里不要抄入学生作答、批改、参考答案或解析。看不清的地方写[看不清]，不要猜。
先判断每道题实际考查的能力，再在该科的现有分类中找匹配项。能归入已有知识点时，category 和 point 必须原样沿用对应的分类，不增设近义名称或移动现有考点。只有现有分类都不适用时才新建 point，优先放入已有大类；同批相同考点沿用同一个名称。tags 用 1 至 3 个简短标签记录题型或次要能力。wrong 表示批改痕迹：打叉或扣分为 true，打勾为 false，没有批改为 null。wrongAnswer 只填照片上学生写的答案。
pitfall 有明确易错点时才写，用一句短话指出这题容易忽略的条件或常见的误解。不要给出正确选项、最终答案或解题步骤。没有明确易错点时，填空字符串。
figureBoxes 只标出解题所需的非文字配图，例如几何图、必须看图才能理解的坐标图或图片选项。每张图用最小矩形装下图形及其字母、刻度等标注，排除题干、答案、批改和其他题目。每个矩形是 [左,上,右,下] 四个 0 至 1000 的数字，相对传入的整张图片，左上为 (0,0)，右下为 (1000,1000)。图彼此分开标，最多 ${MAX_QUESTION_DIAGRAMS} 个。纯文字题、能准确抄成文字的表格、装饰图和无法定位的图返回 []，不要框整页。
只返回 JSON：{"questions":[{"subject":"math","question":"","wrongAnswer":"","correctAnswer":"","pitfall":"","category":"图形与几何","point":"三角形面积","tags":["面积计算"],"wrong":true,"figureBoxes":[[125,240,375,430]]}]}`,[image]));
    if(!Array.isArray(r.questions)||!r.questions.length)throw new Error('未识别到题目，请换一张清晰照片');
    const str=v=>String(v??'').trim();
    return r.questions.filter(Boolean).map(q=>({subject:SUBJECTS.hasOwnProperty(q.subject)?q.subject:'',question:str(q.question),wrongAnswer:str(q.wrongAnswer),correctAnswer:str(q.correctAnswer),pitfall:typeof q.pitfall==='string'?q.pitfall.trim():'',category:str(q.category),point:str(q.point),tags:Array.isArray(q.tags)?q.tags:[],figureBoxes:Array.isArray(q.figureBoxes)?q.figureBoxes.slice(0,12):[],keep:SUBJECTS.hasOwnProperty(q.subject)}));
  },
  async judgeSame(ask){
    const data=ask.map((a,n)=>({n:n+1,新题:a.q.question,已有:a.near.map((m,i)=>({编号:i+1,题目:m.question}))}));
    const r=AI.parse(await AI.chat(`判断每道新题是否和某道已有题是同一道题（只是抄写、标点或识别略有出入）。数字、条件、问法不同就不是同一道。${JSON.stringify(data)}\n只返回 JSON：{"results":[{"n":1,"same":0}]}，same 为已有题编号，没有则为 0`));
    return r.results||[];
  },
  async classify(subject,topics){
    const english=subject===SUBJECTS.english;
    const standards=subject.classifications??[];
    const items=[],pending=[];
    for(const topic of topics){
      const match=english&&englishClassForPoint(topic.point);
      if(match)items.push({from:topic.point,to:match.point,category:match.category});
      else pending.push(topic);
    }
    if(pending.length){
      const names=standards.map(({category,point})=>({category,point}));
      const prompts=pending.map(({point,category,examples},i)=>({
        n:i+1,point:english?englishKnowledgePoint(point):point,category:english?englishKnowledgePoint(category):category,examples
      }));
      const r=AI.parse(await AI.chat(`整理${subject.name}的知识点分类。待整理的大类、知识点名称及代表题：${JSON.stringify(prompts)}\n${names.length?'优先归入这些常规考点：'+JSON.stringify(names)+'。':''}划分方式：${subject.point}。参考代表题，只归并考查同一种能力的知识点。${english?'忽略题型和作答形式。':''}各考点从 ${subject.categories.join('、')} 中选一个大类。同一批里所有归到一起的条目都直接写同一个最终名称。\n只返回 JSON：{"items":[{"n":序号,"to":"最终名称","category":"大类"}]}。每个待整理的序号恰好出现一次，保留的名称也要返回。`));
      for(const x of Array.isArray(r.items)?r.items:[]){
        const topic=Number.isInteger(x?.n)?pending[x.n-1]:null;
        if(!topic)continue;
        const label=typeof x.to==='string'?x.to.trim():'';
        const to=english?englishKnowledgePoint(label):label;
        const match=english?englishClassForPoint(label):null;
        const category=typeof x.category==='string'?x.category.trim():'';
        items.push({from:topic.point,to:match?.point??to,category:match?.category??(english?englishKnowledgePoint(category):category)});
      }
    }
    const byFrom=new Map(items.map(x=>[x.from,x])),byTarget=new Map();
    if(items.length!==topics.length||byFrom.size!==topics.length)throw new Error('分类结果不完整，请再试一次');
    for(const {to,category} of items){
      if(!to||!subject.categories.includes(category)||(byFrom.has(to)&&byFrom.get(to).to!==to)||
        (byTarget.has(to)&&byTarget.get(to)!==category))throw new Error('分类结果不一致，请再试一次');
      byTarget.set(to,category);
    }
    return items;
  },
  async makePractice(subject,mistakes,limit,known,mastered,harder=false,answered=[]){
    const data=mistakes.map((m,i)=>({序号:i+1,知识点:m.point,题目:m.question,易错点:m.pitfall||undefined}));
    const difficulty=harder?
      '用同一考点的较难变式。可把直接给出的条件换成需要提取的信息，增加一步与该考点直接相关的推理，或用更接近正确选项的常见错误做干扰项。仍在小升初范围内，条件和答案要明确。':
      '用常规小升初难度，给出清楚的条件和线索。';
    const tagging=mistakes.some(m=>!m.point)?
      `只给没有知识点的原错题标注知识点，能匹配时沿用已有名称：${known.join('、')||'暂无'}。已掌握、不要出题的知识点：${mastered.join('、')||'暂无'}。`:
      '原错题已有知识点，tags 返回 []。';
    const history=answered.length?`以下是已做过的练习题，仅用来避免重复：${JSON.stringify(answered)}。同样的条件、数值和作答要求，即使改写措辞或调换选项也不要再出。可以继续考同一知识点，但要给出实质不同的变式。\n`:'';
    const text=await AI.chat(`按${subject.name}错题的复习需要出 0 至 ${limit} 道练习。原错题按加入时间从新到旧排列，优先考查靠前的题。
先提炼原错题的核心知识点和容易犯的错误，再从本学科常考题型中独立设计练习。做对练习应能说明学生掌握了原题所考查的能力。用不同的情境、作答任务或信息呈现方式来检验同一个考点。不要照原题的题面或句式套写，也不要只换数字、人名、单词、措辞或选项顺序。几道原错题考查同一种能力时，优先用一道新练习覆盖。只出确实需要的题，没有适合的题时返回 items:[]。
${difficulty}只用纯文字能表达的题。本科出题要求：${subject.rule}。知识点划分方式：${subject.point}。${tagging}每道练习的 point 必须与它所依据的原错题已有或新标注的知识点完全一致。原错题：${JSON.stringify(data)}
${history}这是出题阶段。q 只写完整题面（包括必要材料和选项），不要写答案、解题过程、解析、提示，也不要标注正确选项。只返回 JSON：{"items":[{"q":"纯题面","point":"知识点"}],"tags":[{"n":错题序号,"point":"知识点"}]}`);
    const r=AI.parse(text);
    if(!Array.isArray(r?.items))throw new Error('题目格式有误，请重试');
    const items=r.items.filter(Boolean).map(x=>({id:uid(),question:promptOnly(x.q),point:String(x.point??'').trim()})).filter(x=>x.question);
    const tagged=(Array.isArray(r.tags)?r.tags:[]).filter(Boolean).map(t=>({m:mistakes[t.n-1],point:String(t.point??'').trim()})).filter(t=>t.m&&t.point&&!t.m.point);
    return {items,tagged:tagged.map(t=>({id:t.m.id,point:t.point}))};
  },
  async practiceAnswers(subject,questions){
    const data=questions.map(({item,number})=>({n:number,q:item.question,oldReference:item.answer||undefined}));
    const r=AI.parse(await AI.chat(`这是${subject.name}练习的对答案阶段。按题号写最终答案，计算题保留必要单位，选择题给选项，阅读题用简短的答案要点。不写过程、推导、理由或提示。已有参考内容只作参考。题目：${JSON.stringify(data)}\n只返回 JSON：{"answers":[{"n":1,"answer":"简短答案"}]}`));
    const answers=new Map((Array.isArray(r.answers)?r.answers:[]).filter(Boolean).map(a=>[Number(a.n),shortAnswerOnly(a.answer)]));
    return questions.map(({item,number})=>{
      const shortAnswer=answers.get(number);
      if(!shortAnswer)throw new Error(`没有得到第 ${number} 题的答案，请再试一次`);
      return {id:item.id,shortAnswer};
    });
  },
  async practiceProcess(subject,item){
    const data={q:item.question,answer:savedPracticeAnswer(item),oldReference:item.answer||undefined};
    const r=AI.parse(await AI.chat(`只给这道${subject.name}练习题的解题过程。用纯文本换行分步，尽量简洁。已有答案作参考，发现答案存在错误时明确指出。题目：${JSON.stringify(data)}\n只返回 JSON：{"process":"分步过程"}`));
    const process=typeof r.process==='string'?r.process.trim():'';
    if(!process)throw new Error('没有得到解题过程，请再试一次');
    return process;
  }
};
