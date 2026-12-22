// 科目配置：加科目就加一段，改要求就改文字。键名（如 math）一旦用过不要改
// point: 知识点怎么划分  rule: 出题要求
const ENGLISH_QUESTION_FORMATS=/(?:首字母填空|选词填空|完形填空|阅读填空|补全对话|单项选择)题?|选择题|单选题|多选题|填空题|判断题/g;
const englishQuestionFormats=label=>label.match(ENGLISH_QUESTION_FORMATS)??[];
function englishKnowledgePoint(label){
  const trim=value=>value.replace(/^[\s：:、，,/·-]+|[\s：:、，,/·-]+$/g,'');
  let name=trim(label.replace(ENGLISH_QUESTION_FORMATS,'').replace(/[（［【\[]/g,'(').replace(/[）］】\]]/g,')'));
  // 兼容早期的「题型（知识点）」名称。
  const legacy=name.match(/^\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/);
  if(legacy&&englishQuestionFormats(label).length)name=legacy[1];
  let point='',depth=0;
  for(const char of name){
    if(char==='(')depth++;
    else if(char===')')depth=Math.max(0,depth-1);
    else if(!depth)point+=char;
  }
  return trim(point);
}
const SUBJECTS={
  math:{name:'数学',
    categories:['数与代数','图形与几何','统计与概率','综合与实践'],
    point:'细分到具体题型，如分数除法、行程问题、圆的面积',
    rule:'围绕原错题的知识点和易错点，优先出小学常考的题。可把直接计算改成求缺失量、比较两种解法或在实际情境中应用，选择适合该考点的方式。保留需要辨别的核心关系和常见陷阱，避免生僻技巧。出题前自行验算，确保条件完整、答案明确。'},
  english:{name:'英语',
    categories:['词汇','语法','阅读','写作','综合'],
    classifications:[
      {category:'语法',point:'动词过去式',aliases:['动词过去式拼写','动词过去式（不规则变化）','不规则动词过去式','规则动词过去式']},
      {category:'语法',point:'名词单复数',aliases:['名词复数拼写','语境名词（冠词a后单数）','冠词a后单数','冠词 a 后单数','冠词 a/an 后单数','根据语境填名词（单复数）']},
      {category:'语法',point:'动词第三人称单数',aliases:['动词第三人称单数与固定短语']},
      {category:'语法',point:'副词',aliases:['副词用法']},
      {category:'语法',point:'现在进行时',aliases:['现在进行时（动词-ing）']},
      {category:'语法',point:'情态动词',aliases:['情态动词与动词原形','情态动词can与动词原形']},
      {category:'语法',point:'动词不定式',aliases:[]},
      {category:'词汇',point:'词义辨析',aliases:['名词辨析','名词词义辨析','形容词词义辨析','形容词（颜色词）']},
      {category:'词汇',point:'固定短语',aliases:[]},
      {category:'词汇',point:'固定搭配',aliases:[]}
    ],
    point:[
      '按解题所需的主要能力归入常规教学知识点。在能覆盖题意的情况下选较宽的考点，分类名只写主知识点，不附括号说明。不因个别单词、拼写细节或作答形式新建小类。首字母填空、选词填空、补全对话等题型只记为内部标签。同一篇短文的不同空按各自的知识点归类',
      '语法考点如动词过去式、动词第三人称单数、名词单复数、副词、现在进行时、情态动词',
      '词汇考点如词义辨析、固定短语、固定搭配。同时涉及多个能力时，按决定答案的主要考点归类，其他能力可作标签',
      '动词过去式涵盖规则变化、不规则变化和拼写。冠词 a 或 an 后用名词单数归名词单复数。can 等情态动词后用动词原形归情态动词。考查 to 后跟动词原形时归动词不定式'
    ].join('；'),
    rule:[
      '用小学常见词汇和自然语境，优先考原错题涉及的常考易错规则。',
      '考动词过去式或一般现在时第三人称单数时，必须换成其他常考易错动词。即使原知识点名称包含具体动词，也要保留知识点名称并换用其他动词出题。优先选与原错题同类的拼写变化或不规则形式。',
      '语法题用完整短句或小对话提供线索，让时态、主语或搭配能确定答案。介词和固定搭配优先选常见、容易混淆的用法。',
      '单选题只有一个正确选项。干扰项用符合本考点的常见错误，选项形式一致。阅读题提供简短、完整的材料，答案可从文中找到依据。'
    ].join('\n')},
  chinese:{name:'语文',
    categories:['字词句','古诗文','阅读','写作','综合'],
    point:'按字词、病句、古诗文、阅读理解、作文等细分到具体能力',
    rule:'字词和古诗文考查准确记忆，阅读题自带短文，主观题写清作答要求'}
};
function englishClassForPoint(label){
  const point=englishKnowledgePoint(label);
  return SUBJECTS.english.classifications.find(rule=>rule.point===point||rule.aliases.includes(label)||rule.aliases.includes(point));
}
