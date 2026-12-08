let socialTab='china',socialNode=0,socialYear=0;
function focusSvg(node,fn){
 node.addEventListener('click',fn);
 node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}});
}
function socialRoom(key){
 const k=['history','geography','civics'].includes(key)?key:'history';
 main.innerHTML=header('社會教室','點開地圖與事件，練習用線索解釋現象。')+tabs('social',['history','geography','civics'],k)+'<div id="social-content"></div>';
 const panel=$('#social-content');
 if(k==='history'){
  const item=timeline[socialYear];
  panel.innerHTML='<div class="grid"><div class="card"><h2>世界史時間軸</h2><ol class="timeline">'+timeline.map(([date,name],i)=>'<li><button class="chip" data-era="'+i+'" aria-pressed="'+(i===socialYear)+'"><span>'+date+'</span><b>'+name+'</b></button></li>').join('')+'</ol></div><article class="card"><span class="pill">'+item[0]+'</span><h2 class="block">'+item[1]+'</h2><p>'+item[2]+'</p><h3 class="block">原因、事件與影響</h3><div class="causes">'+['原因','事件','影響'].map((w,i)=>'<div class="node"><small>'+w+'</small><div>'+item[i+3]+'</div></div>').join('')+'</div><div class="block">'+btn('練習歷史判讀','quiz/history','primary')+'</div></article></div>';
  $$('[data-era]').forEach(e=>e.onclick=()=>{socialYear=Number(e.dataset.era);socialRoom(k);$('[data-era="'+socialYear+'"]').focus({preventScroll:true});});
  return;
 }
 if(k==='civics'){
  panel.innerHTML='<div class="card"><h2>投票前，哪些程序值得檢查？</h2><p>假設班會提案禁止某一群同學參加班級活動。先思考各方是否都有表達機會，以及提案會影響誰的權利。</p><div class="block"><details><summary>展開判斷依據</summary><p>先確認資訊公平、人人可發言。再檢查提案是否違反基本權利或公平規則，最後再按程序表決。</p></details></div><div class="block">'+btn('進入公民情境題','quiz/civics','primary')+'</div></div>';
  return;
 }
 const region=regions[socialTab],z=region.zones[socialNode];
 const swatches=['#9fc7ef','#ebd599','#9fd6b7','#edb6a0','#c9baea','#dfb5d3'];
 const map=region.zones.map(([name,d,x,y],i)=>'<g class="map-zone" data-zone="'+i+'" tabindex="0" role="button" aria-label="'+name+'" aria-pressed="'+(i===socialNode)+'"><path d="'+d+'" fill="'+swatches[i]+'" stroke="'+(i===socialNode?'var(--text)':'var(--paper)')+'" stroke-width="'+(i===socialNode?3:1.3)+'"/><text x="'+x+'" y="'+y+'" fill="#25314c" font-size="12" font-weight="750" text-anchor="middle">'+(name==='亞馬遜與巴西'?'巴西':name)+'</text></g>').join('');
 panel.innerHTML='<div class="grid"><section class="card"><div class="row spread"><h2>區域分布</h2><div class="row">'+Object.entries(regions).map(([id,r])=>'<button class="chip" data-map="'+id+'" aria-pressed="'+(id===socialTab)+'">'+r.name+'</button>').join('')+'</div></div><div class="block">'+svg(map,region.name+'區域示意圖').replace('role="img"','role="group"')+'</div><p class="muted micro block">點選區域查看資料。區域示意圖供比較相對位置。</p></section><article class="card"><h2>'+z[0]+'</h2><table class="data-table"><tbody><tr><th scope="row">氣候</th><td>'+z[4]+'</td></tr><tr><th scope="row">地形</th><td>'+z[5]+'</td></tr><tr><th scope="row">農業</th><td>'+z[6]+'</td></tr></tbody></table><div class="block">'+btn('練習地理判讀','quiz/geography','primary')+'</div></article></div>';
 $$('[data-map]').forEach(e=>e.onclick=()=>{socialTab=e.dataset.map;socialNode=0;socialRoom(k);$('[data-map="'+socialTab+'"]').focus({preventScroll:true});});
 $$('[data-zone]').forEach(e=>focusSvg(e,()=>{socialNode=Number(e.dataset.zone);socialRoom(k);$('[data-zone="'+socialNode+'"]').focus({preventScroll:true});}));
}
function bioRoom(key){
 const k=Object.hasOwn(bioContent,key)?key:'cell',item=bioContent[k];
 let active=0,answer=false;
 main.innerHTML=header('生物教室','先從圖中找構造與路徑，再用主動回想檢查理解。')+tabs('bio',Object.keys(bioContent),k)+'<div id="bio-content"></div>';
 function draw(focus){
  const cell=k==='cell'?'<rect x="65" y="53" width="286" height="189" rx="28" fill="#83cfa424" stroke="var(--green)" stroke-width="7"/><rect x="75" y="63" width="266" height="169" rx="21" fill="none" stroke="var(--green)" stroke-dasharray="6 4"/><ellipse cx="247" cy="177" rx="68" ry="42" fill="#77a6e733"/>':'';
  const edges=(item.edges||[]).map(([a,b])=>{
   const start=item.nodes[a].slice(2),end=item.nodes[b].slice(2);
   const unit=Math.hypot(end[0]-start[0],end[1]-start[1]);
   return arrow([start[0]+(end[0]-start[0])*22/unit,start[1]+(end[1]-start[1])*22/unit],[end[0]-(end[0]-start[0])*40/unit,end[1]-(end[1]-start[1])*21/unit]);
  }).join('');
  const nodes=item.nodes.map(([label,,x,y],i)=>'<g class="map-zone" data-bio="'+i+'" tabindex="0" role="button" aria-label="'+label+'" aria-pressed="'+(i===active)+'"><rect x="'+(x-39)+'" y="'+(y-17)+'" width="78" height="34" rx="10" fill="'+(i===active?'var(--accent)':'var(--paper)')+'" stroke="var(--accent)"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="'+(i===active?'var(--paper)':'var(--text)')+'" font-size="14" font-weight="650">'+label+'</text></g>').join('');
  const [label,detail]=item.nodes[active];
  $('#bio-content').innerHTML='<div class="grid"><section class="card"><h2>'+item.title+'</h2><p class="muted micro">'+item.intro+'</p><div class="block">'+svg(arrowDef+cell+edges+nodes,item.title+'互動圖').replace('role="img"','role="group"')+'</div></section><article class="card"><span class="pill">目前選取</span><h2 class="block">'+label+'</h2><p>'+detail+'</p><div class="step"><h3>主動回想</h3><p>'+item.recall[0]+'</p><button id="recall" class="btn block" aria-expanded="'+answer+'">'+(answer?'收起答案':'想好後對答案')+'</button>'+(answer?'<p>'+item.recall[1]+'</p>':'')+'</div><div class="block">'+btn('練習這個考點','quiz/'+k,'primary')+'</div></article></div>';
  $$('[data-bio]').forEach(e=>focusSvg(e,()=>{active=Number(e.dataset.bio);draw('[data-bio="'+active+'"]');}));
  $('#recall').onclick=()=>{answer=!answer;draw('#recall');};
  if(focus)$(focus)?.focus({preventScroll:true});
 }
 draw();
}
let quiz=null,quizClock;
const difficultyNames=['','基礎','應用','進階'];
function optionDisplay(q,i){return '<span class="letter">'+letter(i)+'</span>'+(q.originalOptions?'':'<span class="choice-text">'+rich(q.choices[i])+'</span>');}
function qPriority(q,level){
 const s=stats(x=>x.id===q.id);
 return 12-Math.abs(q.level-level)*5+(q.official?3:0)+(q.explain?1:0)-(s.n?s.p/20+s.n*.7:0);
}
function rememberQuestion(id){
 const i=state.seen.indexOf(id);
 if(i>=0)state.seen.splice(i,1);
 state.seen.push(id);
}
function roundPool(pool,mode){
 const seen=new Set(state.seen);
 const fresh=pool.filter(q=>!seen.has(q.id));
 // Keep timed mock exams at their advertised length even when few questions remain unseen.
 return fresh.length&&mode!=='mock'?fresh:pool;
}
function rotatingRound(){
 return ['unit','mixed','official'].includes(quiz.mode)&&!quiz.route.startsWith('question-');
}
function saveQuizDraft(){
 const serialize=({q,attempted,...item})=>({...item,id:q.id,attempted:[...attempted]});
 const {item,done,pool,used,...draft}=quiz;
 writeSession('quiz:'+quiz.route,{...draft,item:serialize(item),done:done.map(serialize),pool:pool?.map(q=>q.id),used:[...used]});
}
function resumeQuiz(route){
 const saved=readSession('quiz:'+route,null);
 if(!saved||saved.route!==route||!qById.has(saved.item?.id))return false;
 if(saved.mode==='due'&&saved.queue.some(id=>!state.reviews[id]))return false;
 if(saved.mode==='mock'){
  if(route!=='mock'||!Number.isFinite(saved.deadline)||!Number.isInteger(saved.count)||saved.count<1||saved.count>12||!Array.isArray(saved.done)||
   !Array.isArray(saved.mockOrder)||saved.mockOrder.length!==saved.count||new Set(saved.mockOrder).size!==saved.count||
   saved.mockOrder.some(id=>!qById.has(id))||saved.done.length>saved.count||saved.done.some((x,i)=>x?.id!==saved.mockOrder[i]||
    !Number.isInteger(x.selected)||x.selected<0||x.selected>=qById.get(x.id).choices.length)||
   (saved.mockEnd!==undefined&&!['submitted','expired'].includes(saved.mockEnd))||
   (!saved.mockEnd&&saved.item.id!==saved.mockOrder[saved.done.length]))return false;
 }
 const restore=({id,attempted,...item})=>({...item,q:qById.get(id),attempted:new Set(attempted)});
 quiz={...saved,item:restore(saved.item),done:saved.done.map(restore),pool:saved.pool?.map(id=>qById.get(id)).filter(Boolean),used:new Set(saved.used)};
 if(quiz.mode==='mock'&&(quiz.mockEnd||Date.now()>=quiz.deadline)){quizSummary(Date.now()>=quiz.deadline);return true;}
 if(!state.seen.includes(quiz.item.q.id)){
  rememberQuestion(quiz.item.q.id);
  save(true);
 }
 showQuestion();
 return true;
}
function questionSource(q){
 if(q.examYear)return 'https://cap.rcpet.edu.tw/exam/'+q.examYear+'/'+q.examYear+'exam.html';
 return q.source&&!q.source.startsWith('https://chatgpt.com/')?q.source:'';
}
function questionMaterial(q,{includePdf=true}={}){
 const pdf=includePdf?questionPdf(q):'';
 const pdfLink=pdf?'<a class="micro" href="'+pdf+'" target="_blank" rel="noopener">開啟原始題本 PDF 第 '+pdf.split('#page=')[1]+' 頁</a>':'';
 if(q.image)return '<a class="image-link" href="questions/'+q.image+'.png" target="_blank" rel="noopener"><img class="quiz-image" loading="lazy" src="questions/'+q.image+'.png" alt="'+q.alt+'"><span class="micro">開啟原圖</span></a>'+pdfLink;
 if(!q.paperView)return pdfLink;
 const {paper,number,page,y,context}=q.paperView;
 const pages=Array.from({length:page-context+1},(_,i)=>{
  const n=context+i,url='exam-pages/'+paper+'-'+n+'.webp';
  return '<figure class="paper-question-page"><figcaption><span>'+(n===page?'作答第 '+number+' 題':'題組資料')+'</span><a href="'+url+'" target="_blank" rel="noopener">放大原圖</a></figcaption>'+
   '<a class="paper-question-image" href="'+url+'" target="_blank" rel="noopener"><img loading="lazy" width="595" height="822" src="'+url+'" alt="原題圖片，第 '+n+' 頁">'+
   (n===page?'<span aria-hidden="true" class="paper-question-marker" style="top:'+y+'%">'+number+'</span>':'')+'</a></figure>';
 }).join('');
 return '<div class="paper-question-pages">'+pages+pdfLink+'</div>';
}
const bankRoute=/^official-(all|111|114|115)-(all|math|nature|society|chinese|english)-(5|12|20)$/;
function officialPool(year,subject){
 return questions.filter(q=>q.official&&(year==='all'||q.examYear===year)&&(subject==='all'||q.examSubject===subject));
}
function officialBankRoom(){
 main.innerHTML=header('歷屆真題練習','選年份、科目和每輪題數。排在前面的是你還沒看過的題目。')+
  '<section class="card question"><div class="practice-filters"><label class="select">年度<select id="bank-year"><option value="all">全部年度</option><option>115</option><option>114</option><option>111</option></select></label>'+
  '<label class="select">科目<select id="bank-subject"><option value="all">全部科目</option>'+Object.entries(examBankSubjects).map(([id,[name]])=>'<option value="'+id+'">'+name+'</option>').join('')+'</select></label>'+
  '<label class="select">每輪最多<select id="bank-limit"><option value="5">5 題</option><option value="12" selected>12 題</option><option value="20">20 題</option></select></label></div>'+
  '<p class="block" id="bank-count" aria-live="polite"></p><div class="row block"><button class="btn primary" id="bank-start">開始練習</button>'+btn('回測驗選單','quiz')+'</div></section>';
 const year=$('#bank-year'),subject=$('#bank-subject'),limit=$('#bank-limit'),start=$('#bank-start');
 const preference=readSession('official-bank-filter',null);
 if(preference){year.value=preference.year;subject.value=preference.subject;limit.value=preference.limit;}
 function update(){
  writeSession('official-bank-filter',{year:year.value,subject:subject.value,limit:limit.value});
  const pool=officialPool(year.value,subject.value),seen=new Set(state.seen);
  $('#bank-count').textContent=pool.length+' 題符合條件 · '+pool.filter(q=>!seen.has(q.id)).length+' 題未看過';
  start.disabled=!pool.length;
 }
 year.onchange=subject.onchange=limit.onchange=update;
 start.onclick=()=>location.hash='quiz/official-'+year.value+'-'+subject.value+'-'+limit.value;
 update();
}
function termRoom(){
 const subjects=['國文','數學','自然'];
 const panels=subjects.map(subject=>'<section class="card"><h2>'+subject+'</h2><ul class="term-options">'+Object.entries(termSets).filter(([,set])=>set.subject===subject).map(([id,set])=>'<li><h3>'+set.title+'</h3><div class="row">'+(termLessons[id]?btn('從頭學','quiz/term-learn-'+id,'primary'):'')+btn((termLessons[id]?'直接練習':'三課混合練習')+' · '+set.ids.length+' 題','quiz/term-'+id)+'</div></li>').join('')+'</ul></section>').join('');
 main.innerHTML=header('段考教學與練習','不熟就從頭學，熟了可以直接做題。每組從基礎到應用，一次只做一題。')+
 '<p class="term-notice">12/3、12/4 優先練國文、數學、自然。內容依已知考試範圍編排，請對照老師的實際進度；還沒教的先跳過。</p>'+
 '<div class="term-grid block">'+panels+'</div><section class="card block"><h2>要準備五科會考？</h2><p class="muted">這裡是段考專區。會考真題仍有國文、英文、數學、自然與社會，另有歷屆整卷。</p><div class="row block">'+btn('五科會考真題','quiz/official-bank')+btn('歷屆整卷','papers')+'</div></section>';
}
function termLessonRoom(id){
 const l=Object.hasOwn(termLessons,id)?termLessons[id]:null;
 if(!l){termRoom();return;}
 const set=termSets[id],diagram=termDiagrams[id];
 const source=set.subject==='國文'?'chinese':set.subject==='數學'?'math':'nature';
 main.innerHTML='<div class="row study-nav">'+btn('回段考教學與練習','quiz/term')+'<span class="pill">'+set.subject+' · 段考</span></div>'+
 header(set.title,l.goal)+'<div class="lesson-reader">'+
 '<section class="card"><h2>1. 從零開始</h2><ol class="lesson-steps">'+l.sections.map(([h,p])=>'<li><h3>'+h+'</h3><p>'+rich(p)+'</p></li>').join('')+'</ol>'+
 (diagram?'<figure class="term-figure"><svg viewBox="0 0 290 176" role="img" aria-label="'+diagram[0]+'" fill="none" stroke="currentColor" stroke-width="2">'+diagram[1]+'</svg><figcaption>'+diagram[0]+'</figcaption></figure>':'')+'</section>'+
 '<section class="card"><h2>2. 跟著做一題</h2><p class="block">'+rich(l.example[0])+'</p><ol id="term-steps" class="lesson-steps" aria-live="polite"></ol><div class="row block"><button type="button" class="btn primary" id="term-step">看第一步</button><button type="button" class="btn" id="term-reset">收起步驟</button></div></section>'+
 '<section class="card"><h2>3. 先自己想</h2><p class="block">'+l.recall[0]+'</p><details class="lesson-answer block"><summary>想好再看參考答案</summary><p>'+l.recall[1]+'</p></details></section>'+
 '<section class="card"><h2>4. 基礎到應用</h2><p class="muted">答錯先給提示，可以再試一次。做完能重練這輪答錯的題目。</p><div class="row block">'+btn('開始練習 · '+set.ids.length+' 題','quiz/term-'+id,'primary')+'</div></section>'+
 '<aside class="card"><h2>參考資料與題目來源</h2><p class="muted micro">'+termSourceNotes[source]+'</p></aside></div>';
 let i=0;
 const button=$('#term-step');
 const draw=()=>{$('#term-steps').innerHTML=l.example[1].slice(0,i).map(s=>'<li>'+rich(s)+'</li>').join('');button.disabled=i===l.example[1].length;button.textContent=i===0?'看第一步':button.disabled?'已看完':'看下一步';$('#term-reset').disabled=!i;};
 button.onclick=()=>{i++;draw();if(button.disabled)$('#term-reset').focus();};
 $('#term-reset').onclick=()=>{i=0;draw();button.focus();};
 draw();
}
function startTerm(route){
 const id=route.slice(5).replace(/-retry$/,'');
 const set=Object.hasOwn(termSets,id)?termSets[id]:null;
 if(!set){termRoom();return;}
 const review=route.endsWith('-retry');
 const retry=review?readSession('term-retry:'+id,[]):set.ids;
 const ids=Array.isArray(retry)?set.ids.filter(i=>retry.includes(i)):[];
 const pool=ids.map(i=>qById.get(i)).filter(Boolean);
 if(!pool.length){termRoom();return;}
 quiz={route,mode:'term',topic:id,pool,done:[],used:new Set(),level:2,count:pool.length};
 nextQuestion();
}
function quizRoom(topic){
 clearInterval(quizClock);
 if(topic&&resumeQuiz(topic))return;
 if(topic==='term'){termRoom();return;}
 if(topic?.startsWith('term-learn-')){termLessonRoom(topic.slice(11));return;}
 if(topic?.startsWith('term-')){startTerm(topic);return;}
 if(topic==='due'){startDue();return;}
 if(topic==='official-bank'){officialBankRoom();return;}
 if(bankRoute.test(topic??'')){startQuiz('official');return;}
 if(topic==='mixed'||topic==='mock'||topic==='official'){startQuiz(topic);return;}
 const single=topic?.startsWith('question-')?qById.get(topic.slice(9)):null;
 if(single){startQuiz('unit',single.topic,single);return;}
 if(Object.hasOwn(topics,topic)){
  startQuiz('unit',topic);return;
 }
 const units=Object.keys(lessons).filter(k=>(examSwitch()||topicGroup(k)!=='english')&&questions.some(q=>q.topic===k));
 const suggested=recommended(),recommendedUnit=units.includes(suggested)?suggested:units[0];
 const preference=readSession('unit-quiz-filter',recommendedUnit);
 const initial=units.includes(preference)?preference:recommendedUnit;
 const subjects=Object.entries(groups).filter(([id])=>units.some(k=>topicGroup(k)===id));
 main.innerHTML=header('智慧測驗','先自己作答，再看提示與解析。')+
 '<section class="card term-entry row spread"><div><h2>段考教學與練習</h2><p class="muted">國文、數學、自然，選一個已教過的單元。</p></div>'+btn('選段考範圍','quiz/term','primary')+'</section>'+
 '<section class="grid quiz-menu block"><article class="card"><h2>單元測驗</h2><div class="unit-filters"><label class="select" for="quiz-subject">科目<select id="quiz-subject">'+subjects.map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')+'</select></label><label class="select" for="topic-choice">考點<select id="topic-choice"></select></label></div><button class="btn primary block" id="unit-start">開始單元測驗</button></article>'+
 '<article class="card"><h2>綜合練習</h2><div class="quiz-menu-links"><button id="mixed" class="btn">混合測驗 <small>最多 8 題</small></button><button id="mock" class="btn">短版模擬考 <small>12 題 · 18 分鐘</small></button><a class="btn" href="#quiz/official-bank">歷屆真題 <small>'+questions.filter(q=>q.official).length+' 題</small></a>'+btn('歷屆整卷','papers')+'</div></article></section>'+
 '<details class="card block"><summary>題庫來源</summary><p>目前收錄 '+questions.filter(q=>q.official).length+' 題已核對的正式歷屆題及 '+questions.filter(q=>!q.official).length+' 題自編題。正式題標示年份與題號，附來源及原圖（若題目有圖）。</p></details>';
 const subject=$('#quiz-subject'),unit=$('#topic-choice');
 function showUnits(selected){
  unit.innerHTML=units.filter(k=>topicGroup(k)===subject.value).map(k=>'<option value="'+k+'">'+lessons[k].title+'（'+questions.filter(q=>q.topic===k).length+' 題）</option>').join('');
  if(selected)unit.value=selected;
  writeSession('unit-quiz-filter',unit.value);
 }
 subject.value=topicGroup(initial);
 showUnits(initial);
 subject.onchange=()=>showUnits();
 unit.onchange=()=>writeSession('unit-quiz-filter',unit.value);
 $('#unit-start').onclick=()=>location.hash='quiz/'+unit.value;
 $('#mixed').onclick=()=>location.hash='quiz/mixed';
 const savedMock=readSession('quiz:mock',null);
 if(savedMock?.route==='mock'&&Array.isArray(savedMock.done)&&Number.isInteger(savedMock.count)){
  const title=savedMock.mockEnd||Date.now()>=savedMock.deadline?'查看短版模考結果':'繼續短版模擬考';
  $('#mock').innerHTML=title+' <small>已作答 '+savedMock.done.length+' / '+savedMock.count+' 題</small>';
 }
 $('#mock').onclick=()=>location.hash='quiz/mock';
}
function startQuiz(mode,topic,single){
 const route=currentRoute().topic;
 const [,year='all',subject='all',limit=12]=bankRoute.exec(route??'')??[];
 const bank=single?[single]:mode==='official'?officialPool(year,subject):questions.filter(q=>q.official && (mode==='unit'?q.topic===topic:examSwitch()||topicGroup(q.topic)!=='english'));
 if(!bank.length){main.innerHTML=header('智慧測驗','這組條件目前沒有題目。')+btn('返回歷屆真題選單','quiz/official-bank');return;}
 const pool=single?bank:roundPool(bank,mode);
 const level=topic&&stats(q=>q.topic===topic).n&&stats(q=>q.topic===topic).p<55?1:2;
 quiz={route:currentRoute().topic,mode,topic,pool,bankSize:bank.length,revisiting:bank.length>0&&bank.every(q=>state.seen.includes(q.id)),done:[],used:new Set(),level,count:Math.min(pool.length,mode==='unit'?5:mode==='mixed'?8:mode==='official'?Number(limit):12),deadline:mode==='mock'?Date.now()+18*60*1000:null};
 if(mode==='mock'){
  const remaining=[...pool], ordered=[], seenRank=new Map(state.seen.map((id,i)=>[id,i]));
  const counts={};
  while(ordered.length<quiz.count){
   const score=q=>qPriority(q,2)-9*(counts[topicGroup(q.topic)]??0);
   remaining.sort((a,b)=>(seenRank.get(a.id)??-1)-(seenRank.get(b.id)??-1)||score(b)-score(a));
   const q=remaining.shift();
   ordered.push(q.id);
   const group=topicGroup(q.topic);counts[group]=(counts[group]??0)+1;
  }
  quiz.mockOrder=ordered;
  quiz.pool=ordered.map(id=>qById.get(id));
 }
 nextQuestion();
}
function startDue(){
 const today=day();
 const due=Object.entries(state.reviews).filter(([,r])=>r.stage<5&&r.due<=today).sort((a,b)=>a[1].due.localeCompare(b[1].due));
 if(!due.length){main.innerHTML=header('錯題複習','今天的到期題已複習完畢。')+btn('回錯題列表','review');return;}
 quiz={route:'due',mode:'due',done:[],used:new Set(),level:2,count:due.length,queue:due.map(([id])=>id)};
 nextQuestion();
}
function chooseQuestion(){
 if(quiz.mode==='mock')return {q:qById.get(quiz.mockOrder[quiz.done.length])};
 if(quiz.mode==='due'){
  const id=quiz.queue[quiz.done.length],original=qById.get(id),r=state.reviews[id];
  const variants=Object.hasOwn(lessons,original.topic)?questions.filter(q=>q.topic===original.topic&&q.id!==id).sort((a,b)=>a.level-b.level):[];
  return {q:r.stage&&variants.length?variants[(r.stage-1)%variants.length]:original,reviewId:id};
 }
 const available=quiz.pool.filter(q=>!quiz.used.has(q.id));
 if(quiz.mode==='term')return {q:available[0]};
 const seenRank=new Map(state.seen.map((id,index)=>[id,index]));
 const count=(q)=>quiz.done.filter(a=>topicGroup(a.q.topic)===topicGroup(q.topic)).length;
 available.sort((a,b)=>(seenRank.get(a.id)??-1)-(seenRank.get(b.id)??-1)||
  qPriority(b,quiz.level)-qPriority(a,quiz.level)+(quiz.mode!=='unit'?(count(a)-count(b))*9:0));
 return {q:available[0]};
}
function nextQuestion(){
 if(quiz.done.length>=quiz.count){quizSummary();return;}
 const item=chooseQuestion();
 if(!item.q){quizSummary();return;}
 quiz.item={...item,error:0,hint:0,selected:null,attempted:new Set(),recorded:false,firstCorrect:false,revealed:false};
 quiz.used.add(item.q.id);
 rememberQuestion(item.q.id);
 save(true);
 showQuestion();
}
function record(q,choice,first){
 const correct=choice===q.answer;
 rememberQuestion(q.id);
 state.attempts.push({id:q.id,date:day(),choice,first,correct});
 return correct;
}
function reviewWrong(id,cat){
 const existing=state.reviews[id];
 state.reviews[id]={due:plus(day(),1),stage:0,category:existing?.category??categories[cat]};
}
function finishQuestion(solved){
 const item=quiz.item;
 if(item.revealed)return;
 item.revealed=true;
 item.solved=solved;
 quiz.done.push(item);
 if(quiz.mode!=='mock'){
  if(item.reviewId&&item.firstCorrect){
   const r=state.reviews[item.reviewId],stage=r.stage+1;
   const days=stage<5?intervals[stage]-intervals[stage-1]:0;
   state.reviews[item.reviewId]={...r,stage,due:plus(day(),days)};
  }
  if(quiz.mode!=='due')quiz.level=bounds(quiz.level+(item.firstCorrect?1:-1),1,3);
  save();
 }
 showQuestion();
 $('#next-question')?.focus();
}
function submit(){
 const item=quiz.item;
 if(item.selected===null||item.revealed)return;
 const {q,selected}=item;
 if(quiz.mode==='mock'){
  if(quiz.mockEnd)return;
  if(Date.now()>=quiz.deadline){quizSummary(true);return;}
  item.firstCorrect=record(q,selected,true);
  if(!item.firstCorrect)reviewWrong(q.id,q.category);
  item.solved=item.firstCorrect;
  quiz.done.push(item);
  save();
  nextQuestion();
  return;
 }
 const first=!item.recorded, correct=record(q,selected,first);
 item.recorded=true;item.attempted.add(selected);
 if(first)item.firstCorrect=correct;
 if(correct){finishQuestion(true);return;}
 item.error++;item.hint=Math.min(Math.max(item.hint,item.error),q.hints.length);
 reviewWrong(item.reviewId??q.id,q.category);
 item.selected=null;
 save();showQuestion();
 const hint=$('#quiz-feedback');hint?.focus();
}
function showQuestion(){
 saveQuizDraft();
 const {item,mode}=quiz, q=item.q;
 const finished=item.revealed, questionNumber=quiz.done.length+(finished?0:1);
 const modeLabel={unit:'單元測驗',mixed:'混合測驗',official:'正式歷屆題',mock:'短版模擬考',due:'間隔複習',term:'段考快練 · '+(termSets[quiz.topic]?.title??'')}[mode];
 const canRotate=rotatingRound();
 const bankSize=quiz.bankSize??quiz.pool?.length??0;
 const rotationNote=canRotate?(bankSize===1?'此單元目前 1 題，可到混合測驗練其他題。':quiz.revisiting?'這個範圍的題目已看過一輪。先練最久沒看過的題。':''):'';
 main.innerHTML='<div class="question quiz-head"><div class="row spread"><div><span class="muted micro">'+modeLabel+'</span><h1>第 '+questionNumber+' / '+quiz.count+' 題</h1></div>'+
 (canRotate&&bankSize>1?'<button class="btn" id="new-round">換一批題</button>':'')+'</div><progress class="quiz-progress" max="'+quiz.count+'" value="'+quiz.done.length+'" aria-label="已完成題數"></progress>'+
 (rotationNote?'<p class="muted micro">'+rotationNote+'</p>':'')+'</div>'+
 '<section class="card question quiz-card"><div class="row spread"><span class="pill">'+(q.official||'自編題')+'</span><span class="muted micro">'+topics[q.topic][1]+(q.levelUnrated?'':' · '+difficultyNames[q.level])+'</span>'+BankStudy.bookmarkButton(q.id,BankStudy.read().bookmarks.includes(q.id))+'</div>'+
 (mode==='mock'?'<div class="row spread block"><strong id="clock" aria-live="off" aria-label="剩餘時間"></strong><button class="btn" id="early-finish">提早交卷</button></div><p class="muted micro">同一分頁可繼續作答，離開頁面時仍會計時。</p>':'')+
 '<h2 class="block" id="quiz-prompt" tabindex="-1">'+rich(q.prompt)+'</h2>'+
 questionMaterial(q)+
 '<div class="block quiz-choices" role="group" aria-label="選擇答案">'+q.choices.map((_,i)=>'<button class="btn choice'+(finished&&i===q.answer?' choice-correct':'')+'" data-choice="'+i+'" aria-pressed="'+(item.selected===i)+'" '+(finished||item.attempted.has(i)?'disabled':'')+'>'+optionDisplay(q,i)+'</button>').join('')+'</div>'+
 (item.error&&!finished?'<div class="feedback" id="quiz-feedback" tabindex="-1"><b class="incorrect">'+(item.hint?'再試一次 · 提示 '+item.hint:'尚未答對，可以再試一次。')+'</b>'+(item.hint?'<p>'+rich(q.hints[item.hint-1])+'</p>':'')+'</div>':'')+
 (finished?'<div class="feedback"><b class="'+(item.solved?'success':'incorrect')+'">'+(item.solved?'答對了':'本題需要複習')+' · 正解 '+letter(q.answer)+'</b><p>'+rich(q.explain||'答案依官方選擇題答案表。這題目前可核對答案。')+'</p>'+(questionSource(q)?'<p><a href="'+questionSource(q)+'" target="_blank" rel="noopener">查看題目來源</a></p>':'')+'</div>':'')+
 '<div class="row quiz-help">'+(item.error&&!finished?'<button class="btn" id="reveal">'+(q.explain?'看完整解析':'看官方答案')+'</button>':'')+(item.hint<q.hints.length&&item.error&&!finished?'<button class="btn" id="hint">下一個提示</button>':'')+'</div>'+
 '<div class="quiz-action">'+(finished?'<button class="btn primary" id="next-question">'+(quiz.done.length>=quiz.count?'看結果':'下一題')+'</button>':'<button class="btn primary" id="submit" '+(item.selected===null?'disabled':'')+'>'+(mode==='mock'?'確認並下一題':'提交答案')+'</button>')+'</div></section>'+
 '<div class="row question quiz-links">'+btn(mode==='official'?'真題篩選':mode==='due'?'回錯題清單':mode==='term'?'回段考教學與練習':'測驗選單',mode==='official'?'quiz/official-bank':mode==='due'?'review/unit':mode==='term'?'quiz/term':'quiz')+(mode==='term'&&termLessons[quiz.topic]?btn('回本課教學','quiz/term-learn-'+quiz.topic):mode!=='mock'&&Object.hasOwn(lessons,q.topic)?btn('查主題講義','study/'+q.topic+'/quiz-'+quiz.route):'')+'</div>';
 BankStudy.bindBookmarks();
 const newRound=$('#new-round');
 if(newRound)newRound.onclick=()=>startQuiz(quiz.mode,quiz.topic);
 $$('[data-choice]').forEach(e=>e.onclick=()=>{
  item.selected=Number(e.dataset.choice);
  saveQuizDraft();
  $$('[data-choice]').forEach(x=>x.setAttribute('aria-pressed',x===e?'true':'false'));
  $('#submit').disabled=false;
 });
 if(finished){$('#next-question').onclick=()=>{nextQuestion();($('#quiz-prompt')??main).focus();};return;}
 $('#submit').onclick=submit;
 const hint=$('#hint');
 if(hint)hint.onclick=()=>{item.hint++;showQuestion();$('#quiz-feedback').focus();};
 const reveal=$('#reveal');
 if(reveal)reveal.onclick=()=>finishQuestion(false);
 if(mode==='mock'){
  $('#early-finish').onclick=()=>{if(confirm('現在交卷並查看已作答題目的解析？'))quizSummary(Date.now()>=quiz.deadline);};
  initClock();
 }
}
function initClock(){
 clearInterval(quizClock);
 const tick=()=>{
  const e=$('#clock');
  if(!e){clearInterval(quizClock);return;}
  const s=Math.max(0,Math.ceil((quiz.deadline-Date.now())/1000));
  e.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  if(!s)quizSummary(true);
 };
 tick();
 if($('#clock'))quizClock=setInterval(tick,1000);
}
function quizSummary(expired=false){
 clearInterval(quizClock);
 const {done,mode}=quiz;
 if(mode==='mock'){
  if(!quiz.mockEnd){quiz.mockEnd=expired?'expired':'submitted';saveQuizDraft();}
  expired=quiz.mockEnd==='expired';
 }else writeSession('quiz:'+quiz.route,null);
 const correct=done.filter(x=>x.firstCorrect).length;
 const misses=mode==='term'?done.filter(x=>!x.firstCorrect).map(x=>x.q.id):[];
 const retryRoute='term-'+quiz.topic+'-retry';
 if(misses.length)writeSession('term-retry:'+quiz.topic,misses);
 const score=mode==='mock'?'答對 '+correct+' / '+quiz.count+' 題 · 已作答 '+done.length+' 題 · 未作答 '+(quiz.count-done.length)+' 題':'首次答對 '+correct+' / '+done.length+' 題';
 main.innerHTML=header('測驗結果',(expired?'時間到 · ':'')+score)+
 '<section class="card question"><h2>逐題解析</h2>'+
 (done.length?done.map(({q,firstCorrect,selected,attempted},i)=>'<details class="review-item"><summary>第 '+(i+1)+' 題 · '+topics[q.topic][1]+' · '+(firstCorrect?'首次答對':'需要檢討')+'</summary><p>'+rich(q.prompt)+'</p>'+questionMaterial(q)+'<p>作答 '+(attempted.size?[...attempted].map(letter).join('、'):letter(selected??-1)??'未作答')+'。正解 '+letter(q.answer)+(q.originalOptions?'':' · '+rich(q.choices[q.answer]))+'</p><p>'+rich(q.explain||'答案依官方選擇題答案表。這題目前可核對答案。')+'</p>'+(questionSource(q)?'<p><a href="'+questionSource(q)+'" target="_blank" rel="noopener">'+q.official+' · 來源</a></p>':'')+'</details>').join(''):'<p>這次沒有提交答案。</p>')+
 '<div class="row block">'+(misses.length?'<button class="btn primary" id="term-retry">重練這輪錯題 · '+misses.length+' 題</button>':'')+btn('複習錯題','review',misses.length?'':'primary')+
 ((rotatingRound()&&(quiz.bankSize??quiz.pool.length)>1)||mode==='mock'?'<button class="btn" id="repeat">開始下一輪</button>':'')+
 btn(mode==='official'?'真題篩選':mode==='term'?'換段考範圍':'測驗選單',mode==='official'?'quiz/official-bank':mode==='term'?'quiz/term':'quiz')+'</div></section>';
 if($('#term-retry'))$('#term-retry').onclick=()=>{
  writeSession('quiz:'+retryRoute,null);
  if(currentRoute().topic===retryRoute){startTerm(retryRoute);$('#quiz-prompt')?.focus();}
  else location.hash='quiz/'+retryRoute;
 };
 if($('#repeat'))$('#repeat').onclick=()=>startQuiz(mode,quiz.topic);
}
function reviewRoom(){
 const list=Object.entries(state.reviews).sort((a,b)=>a[1].stage===5&&b[1].stage!==5?1:b[1].stage===5&&a[1].stage!==5?-1:a[1].due.localeCompare(b[1].due));
 if(!list.length){
  main.innerHTML='<div class="student-column">'+backLink('返回複習','review')+
   header('單元錯題','還沒有單元錯題。')+BankStudy.reviewLinks('legacy')+quickPracticeButton('開始練習')+'</div>';
  bindQuickPractice();
  return;
 }
 const today=day();
 const status=r=>r.stage===5?'mastered':r.due<=today?'due':'upcoming';
 const due=list.filter(([,r])=>status(r)==='due').length;
 const filters=[['all','全部',list.length],['due','已到期',due],['upcoming','未到期',list.filter(([,r])=>status(r)==='upcoming').length],['mastered','已熟練',list.filter(([,r])=>status(r)==='mastered').length]];
 const active=readSession('review-filter','all');
 const visible=list.filter(([,r])=>active==='all'||active===status(r));
 const byCat=categories.map(c=>[c,list.filter(([,r])=>r.category===c&&r.stage<5).length]);
 main.innerHTML=backLink('返回複習','review')+header('單元錯題','依到期日重練，看看哪些觀念還需要加強。')+BankStudy.reviewLinks('legacy')+
 '<section class="card review-due row spread"><div><h2>'+(due?'今天有 '+due+' 題可以複習':'今天沒有到期題')+'</h2><p class="muted">答錯的題目會自動排入間隔複習。</p></div>'+(due?btn('開始複習 · '+due+' 題','quiz/due','primary'):btn('開始測驗','quiz'))+'</section>'+
 '<div class="grid review-layout block"><section class="card"><h2>錯題清單</h2>'+
 '<div class="row review-filters" role="group" aria-label="篩選錯題">'+filters.map(([id,label,count])=>'<button class="chip" data-review-filter="'+id+'" aria-pressed="'+(id===active)+'">'+label+' '+count+'</button>').join('')+'</div>'+
 (visible.length?visible.map(([id,r],i)=>{const q=qById.get(id);const s=status(r);return '<article class="review-item"><div class="row spread"><h3>'+topics[q.topic][1]+'</h3><span class="pill review-badge '+s+'">'+(s==='mastered'?'已熟練':s==='due'?'已到期':r.due)+'</span></div><p class="muted micro">'+(q.official||'自編題')+' · '+(s==='mastered'?'完成 5 次複習':'第 '+intervals[r.stage]+' 天複習')+'</p><details class="block"><summary>查看題目與近期作答</summary><p>'+rich(q.prompt)+'</p>'+questionMaterial(q)+'<p class="muted micro">'+state.attempts.filter(a=>a.id===id).slice(-6).map(a=>a.date+' '+letter(a.choice)+(a.correct?' 正確':' 錯誤')).join(' · ')+'</p></details><div class="row review-item-actions block"><label class="select" for="category-'+i+'">錯誤類型<select id="category-'+i+'" data-review="'+id+'">'+categories.map(c=>'<option '+(c===r.category?'selected':'')+'>'+c+'</option>').join('')+'</select></label>'+(Object.hasOwn(lessons,q.topic)?btn('主題講義','study/'+q.topic)+btn('同觀念練習','quiz/'+q.topic):btn('同科真題','quiz/official-all-'+q.examSubject+'-12'))+'</div></article>';}).join(''):'<p class="review-empty muted">'+(list.length?'這個篩選目前沒有題目。':'答錯的題目會出現在這裡。')+'</p>')+
 '</section><details class="card resource-disclosure"><summary>待加強的錯誤類型</summary><table class="data-table"><tbody>'+byCat.map(([c,n])=>'<tr><th scope="row">'+c+'</th><td>'+n+' 題</td></tr>').join('')+'</tbody></table><p class="muted micro block">完成到期題後，後續複習會換同觀念變化題。每次首次答對才往下一個間隔前進。</p></details></div>';
 $$('[data-review-filter]').forEach(e=>e.onclick=()=>{
  const filter=e.dataset.reviewFilter;
  writeSession('review-filter',filter);
  reviewRoom();
  $('[data-review-filter="'+filter+'"]').focus({preventScroll:true});
 });
 $$('[data-review]').forEach(e=>e.onchange=()=>{state.reviews[e.dataset.review].category=e.value;save();reviewRoom();document.getElementById(e.id).focus({preventScroll:true});});
}
function settingsRoom(){
 main.innerHTML=header('設定','學習紀錄儲存在此瀏覽器。')+
 '<div class="grid"><section class="card"><h2>備份學習紀錄</h2><p class="muted">更換裝置時，先匯出 JSON 檔，再到新裝置匯入。各裝置的紀錄各自儲存。</p><div class="row block"><button id="export" class="btn primary">匯出紀錄</button></div><label class="select block" for="import-file">選擇備份檔<input type="file" id="import-file" accept=".json,application/json"></label><button class="btn block" id="import" disabled>匯入紀錄</button><p id="file-feedback" class="muted micro" aria-live="polite"></p></section><aside class="card"><h2>外觀</h2><div class="row block">'+[['auto','跟隨系統'],['light','淺色'],['dark','深色']].map(([id,n])=>'<button class="chip" data-theme-choice="'+id+'" aria-pressed="'+(id===state.theme)+'">'+n+'</button>').join('')+'</div></aside></div>';
 $$('[data-theme-choice]').forEach(e=>e.onclick=()=>{state.theme=e.dataset.themeChoice;save();theme();settingsRoom();$('[data-theme-choice="'+state.theme+'"]').focus();});
 $('#export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify({...state,questionBank:{...BankStudy.read(),round:null,examRound:null}},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='CAP-Study-Hub-'+day()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);
 };
 const file=$('#import-file'),importButton=$('#import');
 file.onchange=()=>{importButton.disabled=!file.files.length;$('#file-feedback').textContent='';};
 importButton.onclick=async()=>{
  const active=file.files[0];
  if(!active)return;
  try{
   if(active.size>20_000_000)throw new Error('備份檔超過 20 MB');
   const parsed=JSON.parse(await active.text());
   const incoming=clean(parsed);
   if(!file.isConnected)return;
   if(!confirm('匯入將取代這個瀏覽器目前的學習紀錄。確定匯入？'))return;
   state=incoming;save();if(parsed.questionBank)BankStudy.write(BankStudy.validate(parsed.questionBank));theme();settingsRoom();$('#file-feedback').textContent='已匯入 '+state.attempts.length+' 筆作答紀錄。';
  }catch(e){if(file.isConnected)$('#file-feedback').textContent=e instanceof SyntaxError?'檔案無法讀取，請選擇有效的 JSON 備份。':e.message;}
 };
}
$('#brand-icon').innerHTML=icon('book');
theme();
window.addEventListener('hashchange',()=>{
 clearInterval(quizClock);
 viewedRoute=location.hash;
 render();
 focusHeading();
 window.scrollTo(0,0);
 restoreListScroll();
});
render();
if(localIssue)note('目前無法讀取本機紀錄。你可以在設定匯入備份。');
let displayedDay=day(),displayedPhase=examSwitch();
setInterval(()=>{
 const d=day(),phase=examSwitch();
 if(d!==displayedDay||phase!==displayedPhase){
  if(planDate===displayedDay)planDate=d;
  displayedDay=d;displayedPhase=phase;
  if(currentRoute().page==='home')render();
 }
},60_000);
