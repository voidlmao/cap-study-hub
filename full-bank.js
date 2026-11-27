const examBankSubjects = {
 math:['數學','math',''], nature:['自然','nature',''],
 society:['社會','social',''], chinese:['國文','chinese','reading'], english:['英語閱讀','english','english']
};

const officialTopicIndex={
 '114-math':{
  algebra:[1,2,8,10],symmetry:[3],linear:[4,14],triangles:[5],coord:[6],
  statistics:[7],quadratic:[13],integers:[15,18],similarity:[16],parabola:[21],arc:[23]
 },
 '115-math':{
  integers:[5,11,20],statistics:[6],algebra:[7],inequality:[10,23],
  triangles:[12,15,22],similarity:[21],sequences:[24]
 },
 '114-nature':{
  waves:[1],density:[2,29],ecology:[3],matter:[4,11],earth:[5,13,23],geology:[6,15,16,33],
  photosynthesis:[8],newton:[9,18],body:[12,20],optics:[14,27],atoms:[17],organic:[21],
  electric:[25],heat:[26,40],chemistry:[28,32],genes:[30,35],digestion:[36],astronomy:[37]
 },
 '115-nature':{
  density:[1,18,32,33],geology:[4,8,26],electric:[7,28,35],body:[11,20,39],
  astronomy:[14,15,17,38],waves:[16],organic:[19],heat:[23,30],photosynthesis:[24],
  genes:[25],earth:[27],chemistry:[31,48,49,50],matter:[36],digestion:[37],acid:[40],
  kinetics:[43],newton:[46,47]
 },
 '114-society':{
  'east-asia':[50,51],geography:[41,52,53],civics:[35,36,37,38,42,46,47,48]
 },
 '115-society':{
  geography:[2,4,5,16,18,27,28,29,44,45,49],history:[6,7,15,22,31,34],
  taiwan:[8,9,21,30,32,39,50],'east-asia':[19,20,33,52,53,54],
  civics:[10,11,12,13,14,23,24,25,26,35,36,37,38,41,42,43,46,47,48,51]
 },
 '115-chinese':{chinese:[12,13,18,20,21,22]}
};

const originalQuestionById=new Map(questions.map(q=>[q.id,q]));
for(const [paper,positions] of Object.entries(officialPaperLocations)){
 const [year,subject]=paper.split('-');
 const [name,group,baseTopic]=examBankSubjects[subject];
 const fallback='paper-'+subject;
 if(!Object.hasOwn(topics,fallback))topics[fallback]=[group,name+'整卷題'];
 const selectedTopics=new Map();
 for(const [topic,numbers] of Object.entries(officialTopicIndex[paper]??{})){
  numbers.forEach(number=>selectedTopics.set(number,topic));
 }
 positions.forEach(([page,y,context],index)=>{
  const number=index+1,id='cap'+year+'-'+subject+'-'+number;
  const original=originalQuestionById.get(id);
  if(original){
   original.examYear=year;
   original.examSubject=subject;
   return;
  }
  const source=year==='115'?'papers/'+paper+'.pdf#page='+page:
   'https://chatgpt.com/library?file_id='+paperLibraryIds[year][subject]+'&account_id=personal';
  questions.push({
   id,examYear:year,examSubject:subject,
   topic:selectedTopics.get(number)??(baseTopic||fallback),
   level:2,levelUnrated:true,prompt:'請作答原題中的第 '+number+' 題。',
   official:year+' 年會考・'+name+'第 '+number+' 題',
   paperView:{paper,number,page,y,context},
   source,originalOptions:true,choices:['A','B','C','D'],
   answer:'ABCD'.indexOf(paperKeys[year][subject][index]),
   hints:[],explain:'',category:3
  });
 });
}
for(const [id,subject] of Object.entries({
 'cap111-math13':'math','cap111-sci2':'nature','cap111-social41':'society','cap111-sci20':'nature'
})){
 const q=originalQuestionById.get(id);
 if(q){q.examYear='111';q.examSubject=subject;}
}

function questionPdf(q){
 if(q.id==='cap111-math13')return 'papers/111-math.pdf#page=5';
 if(!q.examYear||!q.examSubject)return '';
 const paper=q.examYear+'-'+q.examSubject;
 const match=/-(\d+)$/.exec(q.id);
 const location=match&&officialPaperLocations[paper]?.[Number(match[1])-1];
 return location?'papers/'+paper+'.pdf#page='+location[0]:'';
}

const rotatedArcQuestion=questions.find(q=>q.id==='cap114-math-23');
Object.assign(rotatedArcQuestion,{
 hints:['旋轉前後 AB 與 AB′ 等長。同一圓上，這兩條弦對應的小弧有什麼關係？',
  '先算不經過 A 的弧 BB′，再用圓周角求旋轉角 ∠BAB′。'],
 explain:'小弧 AB 為 $62^\\circ+54^\\circ=116^\\circ$。旋轉保留長度，所以 $AB=AB\\prime$，小弧 AB′ 也是 $116^\\circ$。依圖，不經過 A 的弧 BB′ 為 $360^\\circ-2(116^\\circ)=128^\\circ$，所以旋轉角 $\\angle BAB\\prime=64^\\circ$。原本 $\\angle BAC=54^\\circ/2=27^\\circ$，旋轉後 $\\angle B\\prime AC\\prime$ 仍是 $27^\\circ$，故 $x=64-27=37$。',
 category:2
});
