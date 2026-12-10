const lessonStages=['段考優先','第 1～4 冊','會考延伸'];
const koUnits=['density','matter','waves','optics','heat','atoms','chemistry','acid','kinetics','organic','pressure'];
const koSource='https://www.efficient.com.tw/?product_id=15099&route=product%2Fproduct';
const archiveSource='https://cap.rcpet.edu.tw/examination.html';
const examSubjects={math:['數學',80],nature:['自然',70],society:['社會',70],chinese:['國文',70],english:['英語閱讀',60]};
let paperClock;
const external=(label,url)=>'<a class="btn" href="'+url+'" target="_blank" rel="noopener">'+label+'</a>';
const quizLink=(label,id)=>btn(label,'quiz/question-'+id);
const hasDemo=k=>['math','physics','social','bio'].includes(topics[k][0]);

function studyRoom(id,detail,section){
 if(id==='materials'){materialsRoom(detail,section);return;}
 if(id==='review-topics'){reviewTopicsRoom(detail);return;}
 if(id==='writing-guide'){writingGuideRoom();return;}
 if(id==='writing-practice'){writingPracticeRoom(detail);return;}
 if(!id){materialsLanding();return;}
 if(id==='classrooms'){
  main.innerHTML='<div class="student-column">'+backLink('返回教材','study')+header('互動教室','')+
   sectionLinks([['數學教室','','math'],['理化實驗室','','physics'],['生物教室','','bio'],['社會教室','','social']])+'</div>';
  return;
 }
 const subject=id?.replace(/^subject-/,'');
 const tab=Object.hasOwn(groups,subject)?subject:'all';
 if(Object.hasOwn(lessons,id)){lessonDetail(lessons[id],detail);return;}
 main.innerHTML=backLink('返回教材','study')+header('單元講義','選科目或搜尋想複習的單元。')+
 '<section class="card study-filter"><div class="row" aria-label="科目">'+[['all','全部'],...Object.entries(groups)].map(([k,name])=>'<a class="chip '+(k===tab?'selected':'')+'" href="#study/'+(k==='all'?'lessons':'subject-'+k)+'" '+(k===tab?'aria-current="page"':'')+'>'+displaySubject(name)+'</a>').join('')+'</div>'+
 '<div class="row block study-search"><label class="select">搜尋單元<input id="lesson-query" type="search" placeholder="例如 弦心距、功率、文言文"></label><label class="select">複習階段<select id="lesson-stage"><option value="">全部階段</option>'+lessonStages.map(s=>'<option>'+s+'</option>').join('')+'</select></label></div></section>'+
 (tab==='physics'?'<section class="card block"><h2>《KO 會考》理化第 3、4 冊</h2><p class="muted">依參考書公開目錄排列 11 個複習單元，可搭配你手上的講義使用。</p><div class="row block">'+koUnits.map(k=>btn(lessons[k].title,'study/'+k)).join('')+'</div><p class="block">'+external('教材公開目錄',koSource)+'</p></section>':'')+
 '<p id="lesson-count" class="muted micro block" aria-live="polite"></p><section id="lesson-list" class="lesson-grid block"></section>';
 const query=$('#lesson-query'),stage=$('#lesson-stage');
 const filterKey='lesson-filter:'+tab;
 const filter=readSession(filterKey,{query:'',stage:''});
 query.value=filter.query;stage.value=filter.stage;
 function update(){
  const term=query.value.trim().toLowerCase();
  const entries=Object.values(lessons).filter(l=>(tab==='all'||l.group===tab)&&(!stage.value||l.stage===stage.value)&&(!term||[l.title,l.goal,l.concept,groups[l.group]].join(' ').toLowerCase().includes(term)));
  $('#lesson-count').textContent=entries.length+' 個單元 · '+entries.filter(l=>state.learned[l.id]).length+' 個已複習';
  $('#lesson-list').innerHTML=entries.map(l=>'<a class="card lesson-tile" href="#study/'+l.id+'"><span class="pill">'+l.stage+'</span><h2>'+l.title+'</h2><p class="muted">'+l.goal+'</p><span class="micro muted">'+groups[l.group]+(state.learned[l.id]?' · 已複習':'')+'</span></a>').join('')||'<p>找不到相符單元，試試較短的關鍵字或切換階段。</p>';
 }
 query.oninput=stage.onchange=()=>{
  writeSession(filterKey,{query:query.value,stage:stage.value});
  update();
 };
 update();
}

function materialsLanding(){
 main.innerHTML='<div class="student-column">'+header('教材','找複習重點、講義和官方範例。')+
  sectionLinks([['分科複習綱要','依科目找觀念與複習重點','study/review-topics'],
   ['歷屆作文原題','選年度，先獨立寫作','study/writing-practice'],
   ['會考作文策略','看題目怎麼拆解，選一種寫作架構','study/writing-guide'],
   ['官方會考教材','找歷屆寫作題本、英聽、數學樣卷與試題說明','study/materials']])+
  '<details class="resource-disclosure block"><summary>單元講義與互動教室</summary>'+
  sectionLinks([['單元講義','依主題讀講義，再練習例題','study/lessons'],['互動教室','用圖解理解觀念','study/classrooms']])+'</details></div>';
}

function materialsRoom(year,category){
 const years=Object.keys(officialMaterials).sort((a,b)=>Number(b)-Number(a));
 const current=years.includes(year)?year:years[0];
 const groups=[
  ['writing','寫作測驗'],['listening','英語聽力'],
  ['math','數學非選擇題'],['guides','試題說明與答案']
 ];
 main.innerHTML='<div class="student-column">'+backLink('返回教材','study')+
  header('官方會考教材','選年度，再找需要的官方資源。')+
  '<label class="select compact-select">年度<select id="materials-year"></select></label>'+
  '<div id="materials-list" class="block"></div>'+
  '<p class="block">'+external('查看官方歷屆試題（另開分頁）',archiveSource)+'</p></div>';
 const select=$('#materials-year');
 for(const choice of years)select.add(new Option(choice+' 年'+(choice==='102'?'（試辦）':''),choice));
 select.value=current;
 select.onchange=()=>{location.hash='study/materials/'+select.value+(groups.some(([key])=>key===category)?'/'+category:'');};
 const list=$('#materials-list'),entry=officialMaterials[current];
 for(const [key,title] of groups){
  const section=document.createElement('details'),heading=document.createElement('summary'),links=document.createElement('div');
  section.className='resource-disclosure';links.className='resource-links';heading.textContent=title;
  section.open=category===key || readSession('material-open:'+current+':'+key,false);
  section.ontoggle=()=>writeSession('material-open:'+current+':'+key,section.open);
  if(!entry[key]?.length)links.textContent='這一年度沒有可用的官方連結。';
  for(const [label,url] of entry[key]??[]){
   const link=document.createElement('a');
   link.href=url;link.target='_blank';link.rel='noopener';
   link.textContent=label;link.setAttribute('aria-label',current+' 年'+title+'：'+label+'（另開分頁）');
   links.append(link);
  }
  section.append(heading,links);list.append(section);
 }
}

function reviewTopicsRoom(subject){
 const current=reviewMaterials.find(entry=>entry.id===subject)??reviewMaterials[0];
 main.innerHTML='<div class="student-column">'+backLink('返回教材','study')+
  header('分科複習綱要','選一科，展開想複習的單元。')+
  '<label class="select compact-select">科目<select id="review-subject"></select></label>'+
  '<section id="review-topics" class="block"></section></div>';
 const select=$('#review-subject'),list=$('#review-topics');
 for(const entry of reviewMaterials)select.add(new Option(entry.title,entry.id));
 select.value=current.id;
 select.onchange=()=>{location.hash='study/review-topics/'+select.value;};
 const heading=document.createElement('h2');
 heading.textContent=current.title+'｜'+current.topics.length+' 個單元';
 list.append(heading);
 for(const [title,points] of current.topics){
  const details=document.createElement('details'),summary=document.createElement('summary'),notes=document.createElement('ul');
  details.className='resource-disclosure';summary.textContent=title;notes.className='block';
  for(const point of points){
   const item=document.createElement('li');
   item.textContent=point;notes.append(item);
  }
  details.append(summary,notes);list.append(details);
 }
}

function writingPracticeRoom(year){
 const years=Object.keys(officialMaterials).filter(y=>/^10[2-9]$|^11[0-5]$/.test(y)&&officialMaterials[y].writing?.some(([label])=>label==='寫作題本')).sort((a,b)=>Number(b)-Number(a));
 const current=years.includes(year)?year:years[0];
 main.innerHTML='<div class="student-column">'+backLink('返回練習','practice')+
  header('歷屆作文原題','一次一題，先獨立寫作。這是原題練習入口，非正式計時考試。')+
  '<label class="select compact-select">年度<select id="writing-year"></select></label>'+
  '<section class="card block"><h2 id="writing-title"></h2><p>請閱讀完整原題與作答注意事項。建議自行計時50分鐘。</p><p><a id="writing-original" class="btn primary" target="_blank" rel="noopener">開啟原題題本（另開分頁）</a></p><label><input type="checkbox" id="writing-finished"> 我已獨立完成作答</label><div id="writing-review" class="block" hidden></div><p class="muted micro">此入口不自動評分、不寫入學習紀錄。逐題私人講義不在本站公開載入。</p></section></div>';
 const select=$('#writing-year');
 years.forEach(y=>select.add(new Option(y+' 年'+(y==='102'?'（試辦）':'正式考'),y)));
 select.value=current;
 select.onchange=()=>{location.hash='study/writing-practice/'+select.value;};
 $('#writing-title').textContent=current+' 年寫作測驗｜CAP/'+current+'/P/Writing/W1/0';
 const paper=officialMaterials[current].writing.find(([label])=>label==='寫作題本')[1];
 $('#writing-original').href=paper;
 const review=$('#writing-review'), finished=$('#writing-finished');
 function syncReview(){
  review.hidden=!finished.checked;
  review.innerHTML=finished.checked?'<div class="row">'+btn('官方樣卷與題本','study/materials/'+current+'/writing')+btn('既有作文策略','study/writing-guide')+PrivateHandbook.writing(current)+'</div>':'';
 }
 finished.onchange=syncReview;
 syncReview();
}

function writingGuideRoom(){
 const frameworks=[
  ['經驗體悟','挑一件事，找出改變想法的關鍵場景。交代事情如何發展，再說明你從中理解了什麼。',110],
  ['觀點論證','先寫出你的判斷。選一個能支持它的例子，再說明例子和判斷的關係，以及適用的條件。',111],
  ['現象分析','從一個可觀察的現象出發，找出共同特徵。試著解釋成因，再寫出它可能帶來的影響。',112],
  ['構想設計','先界定你想解決的問題或服務的對象，再描述構想如何運作。用具體情境說明它的價值。',115]
 ];
 main.innerHTML='<div class="student-column">'+backLink('返回教材','study')+
  header('會考作文策略','先看題目要你做什麼，再選寫作架構。')+
  '<section>'+frameworks.map(([title,body,year])=>'<details class="resource-disclosure"'+(readSession('writing-open:'+year,false)?' open':'')+' data-writing-year="'+year+'"><summary>'+title+'</summary><p>'+body+'</p>'+
  '<div class="row block">'+btn('查看 '+year+' 年寫作題本與樣卷','study/materials/'+year+'/writing')+'</div></details>').join('')+'</section>'+
  '<section class="card block"><h2>遇到圖表或引文</h2><ol class="lesson-steps"><li>圈出題目要求和材料中有用的資訊。</li>'+
  '<li>用自己的話說出材料的關係或重點。</li><li>把材料接到你的經驗、觀點或構想，檢查每段是否回應題目。</li></ol>'+
  '<div class="row block">'+btn('查看 114 年寫作題本與樣卷','study/materials/114/writing')+'</div></section></div>';
 $$('[data-writing-year]',main).forEach(section=>section.ontoggle=()=>
  writeSession('writing-open:'+section.dataset.writingYear,section.open));
}

function lessonDetail(l,detail){
 const selectedDate=detail?.startsWith('task-')?detail.slice(5):day();
 const taskKey=validDate(selectedDate)&&getPlan(selectedDate).items.some(i=>i.k===l.id)?selectedDate+':'+l.id:null;
 const taskLabel=selectedDate===day()?'今日任務':'這天的任務';
 const quizRoute=detail?.startsWith('quiz-')?detail.slice(5):null;
 const resumable=quizRoute&&/^[a-z0-9-]+$/.test(quizRoute)&&readSession('quiz:'+quizRoute,null);
 const stepKey='lesson-step:'+l.id;
 const completion=()=>taskKey?!!state.checks[taskKey]:!!state.learned[l.id];
 const completionLabel=()=>taskKey?(completion()?'取消'+taskLabel+'完成':'完成'+taskLabel):(completion()?'已完成複習':'標記已複習');

 const examples=questions.filter(q=>q.topic===l.id&&q.official).sort((a,b)=>Number(!!b.explain)-Number(!!a.explain));
 const sameSubject=Object.values(lessons).filter(x=>x.group===l.group);
 const beginnerLessons=l.intro?sameSubject.filter(x=>x.intro):[];
 const next=l.intro?beginnerLessons[beginnerLessons.indexOf(l)+1]:sameSubject.filter(x=>x.id!==l.id).sort((a,b)=>Number(!!state.learned[a.id])-Number(!!state.learned[b.id]))[0];
 const practiceCount=questions.filter(q=>q.topic===l.id).length;
 const recall='<section class="card lesson-recall"><h2>'+(l.intro?'先想一題':'主動回想')+'</h2><p>'+rich(l.recall)+'</p><details class="lesson-answer"><summary>想好後對答案</summary><p>'+rich(l.answer)+'</p></details>'+
 (l.intro?'<div class="lesson-actions">'+(resumable?btn('回到剛才的測驗','quiz/'+quizRoute,'primary'):btn('練習本課 · '+practiceCount+' 題','quiz/'+l.id,'primary'))+'</div>':'')+'</section>';
 const intro=l.intro?'<section class="card lesson-intro"><h2>先用白話讀懂</h2><ol class="lesson-steps">'+l.intro.map(([prompt,explanation])=>'<li><strong>'+prompt+'</strong><p>'+rich(explanation)+'</p></li>').join('')+'</ol></section>':'';
 main.innerHTML=backLink('返回教材','study')+'<div class="row study-nav">'+btn(displaySubject(groups[l.group])+'講義','study/subject-'+l.group)+(resumable&&!l.intro?btn('回到剛才的測驗','quiz/'+quizRoute,'primary'):'')+'<span class="pill">'+l.stage+'</span></div>'+
 header(l.title,l.goal)+(l.intro?'<nav class="lesson-chapters" aria-label="國文段考三課">'+tabs('study',beginnerLessons.map(x=>x.id),l.id)+'</nav>':'')+
 '<div class="lesson-reader">'+(l.intro?intro+recall:'')+'<section class="card"><h2>核心觀念</h2><p>'+rich(l.concept)+'</p></section>'+
 '<section class="card"><div class="row spread"><h2>逐步例題</h2><span class="muted micro">教學自編例題</span></div><p>'+rich(l.example)+'</p><ol class="lesson-steps" id="lesson-steps"></ol><div class="row block lesson-actions"><button class="btn" id="lesson-prev" disabled>上一步</button><button class="btn primary" id="lesson-next">看第一步</button><button class="btn" id="lesson-reset" disabled>重新開始</button></div>'+
 (hasDemo(l.id)?'<div class="block">'+btn('搭配互動圖解',''+topics[l.id][0]+'/'+l.id)+'</div>':'')+'</section>'+
 '<section class="card"><h2>常見卡點</h2><p>'+rich(l.trap)+'</p></section>'+
 (l.intro?'':recall)+
 '<section class="card lesson-actions"><h2>'+(l.intro?'複習紀錄':'換題練習')+'</h2>'+
 (!l.intro||examples.length?'<div class="row block">'+(l.intro?'':btn('開始單元測驗','quiz/'+l.id,'primary'))+examples.slice(0,4).map(q=>quizLink(q.official,q.id)).join('')+'</div>':'')+
 (examples.length>4?'<details class="block"><summary>本單元另有 '+(examples.length-4)+' 題真題</summary><div class="row block">'+examples.slice(4).map(q=>quizLink(q.official,q.id)).join('')+'</div></details>':'')+
 '<div class="row block"><button class="btn" id="learned" aria-pressed="'+completion()+'">'+completionLabel()+'</button><button class="btn" id="print-lesson">列印／存成 PDF</button>'+(next?btn('接著讀 '+next.title,'study/'+next.id):'')+'</div></section></div>';
 let step=bounds(Number(readSession(stepKey,0))||0,0,l.steps.length);
 function update(){
  writeSession(stepKey,step);
  $('#lesson-steps').innerHTML=l.steps.slice(0,step).map(s=>'<li>'+rich(s)+'</li>').join('');
  $('#lesson-prev').disabled=step===0;
  $('#lesson-reset').disabled=step===0;
  $('#lesson-next').disabled=step===l.steps.length;
  $('#lesson-next').textContent=step===0?'看第一步':step===l.steps.length?'已看完':'下一步';
  $('#lesson-steps').setAttribute('aria-live','polite');
 }
 $('#lesson-next').onclick=()=>{step++;update();if($('#lesson-next').disabled)$('#lesson-prev').focus();};
 $('#lesson-prev').onclick=()=>{step--;update();if($('#lesson-prev').disabled)$('#lesson-next').focus();};
 $('#lesson-reset').onclick=()=>{step=0;update();$('#lesson-next').focus();};
 $('#learned').onclick=e=>{
  if(taskKey){
   if(completion())delete state.checks[taskKey];
   else{
    state.checks[taskKey]=true;
    state.learned[l.id]=true;
   }
   note((completion()?'已完成':'已取消')+taskLabel);
  }else if(completion())delete state.learned[l.id];
  else state.learned[l.id]=true;
  save();
  e.currentTarget.setAttribute('aria-pressed',String(completion()));
  e.currentTarget.textContent=completionLabel();
 };
 $('#print-lesson').onclick=()=>{
  const original=$('#lesson-steps').innerHTML;
  $('#lesson-steps').innerHTML=l.steps.map(s=>'<li>'+rich(s)+'</li>').join('');
  window.addEventListener('afterprint',()=>{const list=$('#lesson-steps');if(list)list.innerHTML=original;},{once:true});
  window.print();
 };
 update();
}

function papersRoom(id,detail){
 const match=/^(114|115)-(math|nature|society|chinese|english)$/.exec(id??'');
 if(match){
  const question=/^q(\d{1,2})$/.exec(detail??'');
  const n=Number(question?.[1]);
  if(n>=1&&n<=paperKeys[match[1]][match[2]].length&&state.papers[id]?.submitted){
   paperQuestionReview(id,match[1],match[2],n);
  }else paperDetail(id,match[1],match[2]);
  return;
 }
 const years=Object.keys(officialMaterials).sort((a,b)=>Number(b)-Number(a));
 const year=years.includes(id)?id:Object.keys(paperKeys).sort().at(-1);
 const keys=paperKeys[year];
 main.innerHTML='<div class="student-column">'+backLink('返回練習','practice')+
 header('歷屆試卷','依年度與科目找一份題本。')+
 '<label class="select compact-select">年度<select id="paper-year">'+years.map(value=>
  '<option value="'+value+'"'+(year===value?' selected':'')+'>'+value+' 年'+(value==='102'?'（試辦）':'')+'</option>').join('')+'</select></label>'+
 (keys?sectionLinks(Object.entries(examSubjects).map(([subject,[name,minutes]])=>{
  const paperId=year+'-'+subject,p=state.papers[paperId];
  const description=keys[subject].length+' 題選擇題 · '+minutes+' 分鐘'+(p?.submitted?' · 查看上次成績':p?' · 繼續作答':'');
  return [name,description,'papers/'+paperId];
 })):'<p class="block">本站尚未提供這一年的線上作答。</p>')+
 '<div class="row block">'+btn('查看 '+year+' 年官方教材','study/materials/'+year)+
 (keys?'<details class="resource-disclosure"><summary>試題說明與答案</summary><div class="row">'+
  external('官方試題說明（另開分頁）','papers/'+year+'-description.pdf')+
  external('官方選擇題答案（另開分頁）','papers/'+year+'-answer.pdf')+'</div></details>':'')+'</div></div>';
 $('#paper-year').onchange=event=>{location.hash='papers/'+event.target.value;};
}
function paperBook(year,subject){
 return 'papers/'+year+'-'+subject+'.pdf';
}
function paperQuestionReview(id,year,subject,n){
 const [name]=examSubjects[subject],p=state.papers[id],choice=p.answers[n-1];
 const answer=paperKeys[year][subject][n-1];
 const q=qById.get('cap'+year+'-'+subject+'-'+n);
 const page=officialPaperLocations[id]?.[n-1]?.[0];
 const original=paperBook(year,subject)+(page?'#page='+page:'');
 main.innerHTML='<div class="row study-nav">'+btn('回交卷結果','papers/'+id)+
  external(page?'開啟原題本第 '+page+' 頁':'開啟原始題本並找第 '+n+' 題',original)+'</div>'+
  header(year+' 年會考・'+name+'第 '+n+' 題','整卷檢討')+
  '<section class="card question"><div class="row"><span class="pill">你的作答 '+(choice??'未答')+'</span><span class="pill">正解 '+answer+'</span></div>'+
  (q?questionMaterial(q):'')+
  (q?.explain?'<div class="feedback"><h3>解題解析</h3><p>'+rich(q.explain)+'</p></div><div class="row block">'+btn('回主題講義','study/'+q.topic)+'</div>':
   '<p class="block">本站可核對這題的官方答案。</p><div class="row block">'+
   external('官方試題說明（精選示例）','papers/'+year+'-description.pdf')+'</div>')+'</section>';
}
function paperScore(p,key){
 return p.answers.reduce((n,a,i)=>n+Number(a===key[i]),0);
}
function paperWorkspace(count){
 return '<div class="paper-workspace" data-pane="book"><div class="paper-pane-toggle row" role="group" aria-label="作答畫面">'+
  '<button class="chip" id="paper-show-book" aria-controls="paper-book-panel">看題本</button>'+
  '<button class="chip" id="paper-show-answers" aria-controls="paper-answer-panel">填作答卡</button></div>'+
  '<div class="paper-columns"><section class="card paper-book-panel" id="paper-book-panel" aria-label="題本">'+
  '<div class="row spread"><h2>題本</h2><label class="row">跳到題號 <select id="paper-question-number">'+
  Array.from({length:count},(_,i)=>'<option value="'+i+'">第 '+(i+1)+' 題</option>').join('')+
  '</select></label></div><div class="row block"><span id="paper-page-number" class="muted micro"></span>'+
  '<a id="paper-open-pdf" class="micro" target="_blank" rel="noopener">另開目前頁 PDF</a></div>'+
  '<div class="paper-book-pages" id="paper-book-pages" tabindex="0" aria-label="原始題本頁面"></div></section>';
}
function bindPaperWorkspace(id,positions){
 const workspace=$('.paper-workspace'),pages=$('#paper-book-pages'),select=$('#paper-question-number');
 const toggleBook=$('#paper-show-book'),toggleAnswers=$('#paper-show-answers');
 const key='paper-position:'+id;
 const saved=readSession(key,{});
 const paper=state.papers[id];
 const firstUnanswered=paper.answers.indexOf(null);
 let index=paper.cursor ?? (Number.isInteger(saved.index)&&positions[saved.index]?saved.index:Math.max(0,firstUnanswered));
 let pane=saved.pane==='answers'?'answers':'book';
 function scrollToQuestion(){
  const marker=$('.paper-reader-marker',pages);
  if(marker&&pages.clientHeight)pages.scrollTop=marker.offsetTop-8;
 }
 function updateQuestion(){
  const [page,y,context]=positions[index];
  select.value=index;
  $('#paper-page-number').textContent='第 '+(index+1)+' 題 · PDF 第 '+page+' 頁';
  $('#paper-open-pdf').href=paperBook(...id.split('-'))+'#page='+page;
  pages.innerHTML=Array.from({length:page-context+1},(_,offset)=>{
   const n=context+offset,url='exam-pages/'+id+'-'+n+'.webp';
   return '<a class="paper-question-image" href="'+url+'" target="_blank" rel="noopener"><img src="'+url+'" width="595" height="822" alt="題本第 '+n+' 頁圖片">'+
     (n===page?'<span class="paper-question-marker paper-reader-marker" style="top:'+y+'%">'+(index+1)+'</span>':'')+'</a>';
  }).join('');
  if(context===page)requestAnimationFrame(scrollToQuestion);
  else pages.scrollTop=0;
  $$('[data-answer-row]').forEach(row=>row.classList.toggle('current-paper-row',Number(row.dataset.answerRow)===index));
  writeSession(key,{index,pane});
 }
 function show(next){
  pane=next;
  workspace.dataset.pane=pane;
  toggleBook.setAttribute('aria-pressed',String(pane==='book'));
  toggleAnswers.setAttribute('aria-pressed',String(pane==='answers'));
  writeSession(key,{index,pane});
 }
 select.onchange=()=>updateIndex(Number(select.value));
 function updateIndex(next){
  index=next;
  paper.cursor=index;
  paper.lastActive=Date.now();
  save(true);
  updateQuestion();
 }
 toggleBook.onclick=()=>{
  show('book');
  if(positions[index][0]===positions[index][2])requestAnimationFrame(scrollToQuestion);
 };
 toggleAnswers.onclick=()=>{
  show('answers');
  const row=$('[data-answer-row="'+index+'"]');
  row?.scrollIntoView({block:'nearest'});
 };
 $$('[data-locate-question]').forEach(button=>button.onclick=()=>{
  show('book');
  updateIndex(Number(button.dataset.locateQuestion));
  if(toggleBook.getClientRects().length)toggleBook.focus({preventScroll:true});
 });
 show(pane);
 updateQuestion();
 return {select:updateIndex};
}
function paperDetail(id,year,subject){
 const [name,mins]=examSubjects[subject],key=paperKeys[year][subject];
 let p=state.papers[id];
 const caption=year+' 年會考・'+name;
 const inlineBook=subject==='math'&&officialPaperLocations[id];
 const paperLink=external('開啟官方題本（另開分頁）',paperBook(year,subject));
 const toolbar=(!p||p.submitted?backLink('返回歷屆試卷','papers/'+year):'')+
  '<div class="row study-nav">'+paperLink+'</div>';
 if(!p){
  main.innerHTML='<div class="student-column">'+backLink('返回歷屆試卷','papers/'+year)+header(caption,key.length+' 題選擇題 · '+mins+' 分鐘')+
   '<section class="card"><h2>作答前</h2><p>'+(subject==='math'?'此作答卡只計算選擇題。':'先開啟題本，再依題號填寫答案。')+
   ' 作答會自動儲存，交卷後可核對答案。</p>'+
   (subject==='math'?'<p class="block"><a href="#study/materials/'+year+'/math">查看數學非選擇題樣卷</a></p>':'')+
   '<form id="paper-start" class="block"><label class="select compact-select">計時方式<select name="timing">'+
   '<option value="timed">限時作答（'+mins+' 分鐘）</option><option value="untimed">不限時作答</option>'+
   '</select></label><div class="row block"><button class="btn primary">開始作答</button>'+paperLink+'</div></form></section></div>';
  $('#paper-start').onsubmit=event=>{
   event.preventDefault();
   const timed=new FormData(event.currentTarget).get('timing')==='timed';
   state.papers[id]={answers:Array(key.length).fill(null),deadline:timed?Date.now()+mins*60_000:0,
    submitted:false,cursor:0,lastActive:Date.now()};
   save();
   renderNavigation('papers',id);
   paperDetail(id,year,subject);
   focusHeading();
  };
  return;
 }
 function submit(){
  if(p.submitted)return;
  p.submitted=true;
  p.answers.forEach((choice,i)=>{
   const q=qById.get('cap'+year+'-'+subject+'-'+(i+1));
   if(!q||!choice)return;
   if(!record(q,'ABCD'.indexOf(choice),true))reviewWrong(q.id,q.category);
  });
  save();renderNavigation('papers',id);paperDetail(id,year,subject);focusHeading();
 }
 if(!p.submitted&&p.deadline>0&&Date.now()>=p.deadline){submit();return;}
 if(p.submitted){
  clearInterval(paperClock);
  const score=paperScore(p,key), unanswered=p.answers.filter(x=>!x).length;
  const rows=key.split('').map((a,i)=>{
   const choice=p.answers[i],q=qById.get('cap'+year+'-'+subject+'-'+(i+1));
   return '<tr '+(choice!==a?'class="paper-miss"':'')+'><th scope="row">'+(i+1)+'</th><td>'+(choice??'未答')+'</td><td>'+a+'</td><td>'+btn(q?.explain?'看解析':'看原題','papers/'+id+'/q'+(i+1))+'</td></tr>';
  }).join('');
  main.innerHTML=toolbar+header(caption,'答對 '+score+' / '+key.length+' 題 · 未答 '+unanswered+' 題')+
   '<section class="card question"><div class="row spread"><h2>交卷結果</h2><button class="btn" id="paper-restart">重新作答</button></div><div class="row block">'+external('官方答案','papers/'+year+'-answer.pdf')+external('官方試題說明','papers/'+year+'-description.pdf')+btn('錯題複習','review')+'<label class="row"><input id="paper-errors" type="checkbox">只看錯題與未答</label></div>'+
   '<table class="data-table"><thead><tr><th scope="col">題號</th><th scope="col">作答</th><th scope="col">正解</th><th scope="col">檢討</th></tr></thead><tbody>'+rows+'</tbody></table></section>';
  const errors=$('#paper-errors');
  const filterKey='paper-errors:'+id;
  errors.checked=readSession(filterKey,false);
  const filter=()=>$('.data-table').classList.toggle('only-misses',errors.checked);
  errors.onchange=()=>{writeSession(filterKey,errors.checked);filter();};
  filter();
  $('#paper-restart').onclick=()=>{if(confirm('重新作答會清除這份作答卡的上次結果。確定重新作答？')){delete state.papers[id];save();renderNavigation('papers',id);paperDetail(id,year,subject);focusHeading();}};
  return;
 }
 main.innerHTML=toolbar+header(caption,'依題本題號選擇答案，點已選的字母可取消。')+
  (inlineBook?paperWorkspace(key.length):'')+
  '<section class="card question paper-answer-panel" id="paper-answer-panel" aria-label="作答卡"><div class="paper-head"><div class="row spread"><h2>作答卡</h2><strong id="paper-clock"></strong></div><div class="row spread"><span id="paper-progress" class="muted"></span><button class="btn primary" id="paper-submit">交卷看結果</button></div></div>'+
  '<div class="paper-grid">'+p.answers.map((choice,i)=>'<div class="paper-row" role="group" data-answer-row="'+i+'" aria-label="第 '+(i+1)+' 題">'+(inlineBook?'<button type="button" class="ghost paper-row-number" data-locate-question="'+i+'" aria-label="在題本定位第 '+(i+1)+' 題">'+(i+1)+'</button>':'<b>'+(i+1)+'</b>')+[...'ABCD'].map(a=>'<button class="chip" data-paper="'+i+'" value="'+a+'" aria-pressed="'+(choice===a)+'">'+a+'</button>').join('')+'</div>').join('')+'</div></section>'+(inlineBook?'</div></div>':'');
 const reader=inlineBook?bindPaperWorkspace(id,inlineBook):null;
 const cursor=p.cursor ?? p.answers.indexOf(null);
 if(p.answers.some(Boolean)){
  requestAnimationFrame(()=>{
   if(location.hash!=='#papers/'+id)return;
   const target=p.answers.every(Boolean)?$('#paper-submit'):$('[data-answer-row="'+cursor+'"]');
   if(target?.getClientRects().length)target.scrollIntoView({block:'nearest'});
  });
 }
 const progress=()=>{$('#paper-progress').textContent=p.answers.filter(Boolean).length+' / '+key.length+' 題已作答';};
 progress();
 $$('[data-paper]').forEach(e=>e.onclick=()=>{
  if(p.deadline&&Date.now()>=p.deadline){submit();return;}
  const i=Number(e.dataset.paper);
  reader?.select(i);
  p.answers[i]=p.answers[i]===e.value?null:e.value;
  p.cursor=i;
  p.lastActive=Date.now();
  $$('button',e.parentElement).forEach(x=>x.setAttribute('aria-pressed',String(x.value===p.answers[i])));
  save();progress();
 });
 $('#paper-submit').onclick=()=>{if(confirm('現在交卷並查看正式答案？'))submit();};
 if(!p.deadline){$('#paper-clock').textContent='不限時';return;}
 const tick=()=>{
  const seconds=Math.max(0,Math.ceil((p.deadline-Date.now())/1000));
  if(!seconds){submit();return;}
  $('#paper-clock').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 };
 tick();
 if(!p.submitted)paperClock=setInterval(tick,1000);
}
