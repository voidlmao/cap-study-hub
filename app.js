const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>[...root.querySelectorAll(s)];
const main=$('#main');
const symbols={
 book:'<path d="M3 5c3-1 6-1 9 1v15c-3-2-6-2-9-1zM21 5c-3-1-6-1-9 1v15c3-2 6-2 9-1z"/>',
 study:'<path d="M5 3h14v18H5zM9 7h6M9 11h6M9 15h4"/>',
 papers:'<path d="M8 4h12v15H8zM4 8v14h12M11 8h6M11 12h6"/>',
 home:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
 math:'<path d="m3 20 18-16v16zM15 20v-5h6"/>',
 physics:'<path d="M9 3h6m-5 0v7l-6 9a1.4 1.4 0 0 0 1 2h14a1.4 1.4 0 0 0 1-2l-6-9V3M7 15h10"/>',
 social:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 bio:'<path d="M20 4C9 3 4 8 5 14c1 6 11 7 14-1 1-2 1-6 1-9ZM3 21l11-11"/>',
 quiz:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M8 12l2 2 4-4M8 17h8"/>',
 review:'<path d="M4 10a8 8 0 1 1 1 7M4 5v5h5m3-2v5l3 2"/>',
 settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="var(--paper)"/><circle cx="16" cy="12" r="2" fill="var(--paper)"/><circle cx="10" cy="18" r="2" fill="var(--paper)"/>',
 calendar:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 10h16"/>',
 moon:'<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>',
 play:'<path d="m8 5 11 7-11 7z"/>',
 more:'<path d="M4 6h16M4 12h16M4 18h16"/>'
};
const icon=(key)=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+symbols[key]+'</svg>';
const nav={home:'學習總覽',study:'主題講義',papers:'歷屆整卷',math:'數學教室',physics:'理化實驗室',social:'社會教室',bio:'生物教室',quiz:'智慧測驗',review:'錯題複習',settings:'紀錄與設定'};
const tz='Asia/Taipei';
const dateFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:tz});
const dateLabel=new Intl.DateTimeFormat('zh-TW',{timeZone:tz,month:'long',day:'numeric',weekday:'long'});
const day=()=>dateFormat.format(new Date());
$('#skip-main').onclick=e=>{e.preventDefault();main.focus();};
const plus=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+86400000*n).toISOString().slice(0,10);
const remaining=(d,t=day())=>Math.round((Date.parse(d)-Date.parse(t))/86400000);
const examSwitch=()=>Date.now()>=Date.parse('2026-12-04T18:00:00+08:00');
const letter=(i)=>'ABCD'[i];
const qById=new Map(questions.map(q=>[q.id,q]));
const dataKey='cap-study-hub-v1';
const validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d));
const intervals=[1,3,7,14,30];
const initial=()=>({version:1,checks:{},attempts:[],seen:[],reviews:{},papers:{},learned:{},theme:'auto'});
function clean(s){
 if(!s||s.version!==1||!s.checks||Array.isArray(s.checks)||!Array.isArray(s.attempts)||!s.reviews||Array.isArray(s.reviews)||!['auto','light','dark'].includes(s.theme))throw Error('檔案格式不符');
 const result=initial();
 result.theme=s.theme;
 for(const [k,v] of Object.entries(s.checks)){if(/^\d{4}-\d\d-\d\d:[a-z][a-z0-9-]*$/.test(k)&&v===true)result.checks[k]=true;}
 result.attempts=s.attempts.filter(a=>a&&qById.has(a.id)&&validDate(a.date)&&Number.isInteger(a.choice)&&a.choice>=-1&&a.choice<qById.get(a.id).choices.length&&typeof a.first==='boolean').map(a=>({id:a.id,date:a.date,choice:a.choice,first:a.first,correct:a.choice===qById.get(a.id).answer}));
 const seen=new Set();
 for(const id of [...result.attempts.map(a=>a.id),...(Array.isArray(s.seen)?s.seen:[])]){
  if(!qById.has(id))continue;
  seen.delete(id);
  seen.add(id);
 }
 result.seen=[...seen];
 for(const [id,r] of Object.entries(s.reviews)){
  if(qById.has(id)&&r&&validDate(r.due)&&Number.isInteger(r.stage)&&r.stage>=0&&r.stage<=intervals.length&&categories.includes(r.category))result.reviews[id]={due:r.due,stage:r.stage,category:r.category};
 }
 for(const [id,value] of Object.entries(s.learned??{})){
  if(Object.hasOwn(lessons,id)&&value===true)result.learned[id]=true;
 }
 for(const [id,paper] of Object.entries(s.papers??{})){
  const match=/^(114|115)-(math|nature|society|chinese|english)$/.exec(id);
  if(!match||!paper||!Array.isArray(paper.answers)||!Number.isFinite(paper.deadline)||typeof paper.submitted!=='boolean')continue;
  const count=paperKeys[match[1]][match[2]].length;
  if(paper.answers.length!==count)continue;
  result.papers[id]={answers:paper.answers.map(x=>typeof x==='string'&&/^[ABCD]$/.test(x)?x:null),deadline:paper.deadline,submitted:paper.submitted};
 }
 return result;
}
let state=initial(), localIssue=false;
try{const raw=localStorage.getItem(dataKey);if(raw)state=clean(JSON.parse(raw));}catch{localIssue=true;}
let noticeTimer;
function note(t){$('#status').textContent=t;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#status').textContent='',4400);}
function save(silent=false){try{localStorage.setItem(dataKey,JSON.stringify(state));}catch{if(!silent)note('瀏覽器目前無法儲存，請匯出備份。');}}
const darkMedia=matchMedia('(prefers-color-scheme: dark)');
function theme(){
 const dark=state.theme==='dark'||state.theme==='auto'&&darkMedia.matches;
 document.documentElement.dataset.theme=dark?'dark':'light';
 $('#theme').innerHTML=icon('moon')+' '+(dark?'淺色模式':'深色模式');
 $('#mobile-theme').innerHTML=icon('moon');
}
function flip(){state.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';save();theme();if(currentRoute().page==='settings')render();}
darkMedia.addEventListener('change',theme);
$('#theme').onclick=$('#mobile-theme').onclick=flip;
function tex(s){return globalThis.katex.renderToString(s,{throwOnError:false,output:'htmlAndMathml'});}
function rich(s){return s.split('$').map((part,i)=>i%2?'<span class="math">'+tex(part)+'</span>':part).join('');}
function header(title,desc){return '<div class="page-head"><h1>'+title+'</h1><p class="muted">'+desc+'</p></div>';}
const sessionFallback=new Map();
function readSession(key,fallback){
 try{return JSON.parse(sessionStorage.getItem('cap:'+key))??sessionFallback.get(key)??fallback;}
 catch{return sessionFallback.get(key)??fallback;}
}
function writeSession(key,value){
 if(value===null)sessionFallback.delete(key);else sessionFallback.set(key,value);
 try{if(value===null)sessionStorage.removeItem('cap:'+key);else sessionStorage.setItem('cap:'+key,JSON.stringify(value));}catch{}
}
function btn(text,href,extra=''){return '<a class="btn '+extra+'" href="#'+href+'">'+text+'</a>';}
function currentRoute(){
 const [page,topic,detail]=location.hash.slice(1).split('/');
 return {page:Object.hasOwn(nav,page)?page:'home',topic,detail};
}
function tabs(route,keys,selected){
 return '<div class="row tabs">'+keys.map(k=>'<a class="chip '+(selected===k?'selected':'')+'" '+(selected===k?'aria-current="page" ':'')+'href="#'+route+'/'+k+'">'+topics[k][1]+'</a>').join('')+'</div>';
}
function topicGroup(k){return Object.hasOwn(lessons,k)?lessons[k].group:topics[k][0];}
function topicLink(k){return 'study/'+k;}
function stats(filter){
 const items=state.attempts.filter(a=>a.first&&filter(qById.get(a.id)));
 return {n:items.length,p:items.length?Math.round(items.filter(a=>a.correct).length*100/items.length):0};
}
function priority(k){
 const prior={arc:8,work:7,conserve:6,chord:5,chinese:4,energy:3,geography:2};
 const s=stats(q=>q.topic===k);
 const due=Object.entries(state.reviews).filter(([id,v])=>qById.get(id).topic===k&&v.stage<5&&v.due<=day()).length;
 return (s.n?(100-s.p)*.25-12:(prior[k]||0))+due*30;
}
function recommended(){return Object.keys(lessons).filter(k=>examSwitch()||topicGroup(k)!=='english').sort((a,b)=>priority(b)-priority(a))[0];}
const prePlans={
 '2026-11-26':['work','energy'],'2026-11-27':['arc','conserve','chinese'],'2026-11-28':['chord','newton','geography'],
 '2026-11-29':['similarity','orbit','cell'],'2026-11-30':['work','arc','chinese'],'2026-12-01':['energy','earth'],
 '2026-12-02':['chord','conserve','civics'],'2026-12-03':['arc','work'],'2026-12-04':['chinese','geography']
};
let planDate=day();
function getPlan(d){
 const w=new Date(d+'T12:00:00Z').getUTCDay();
 const light=w===2||w===4;
 const after=d>'2026-12-04'||d==='2026-12-04'&&examSwitch();
 const sets=[['ecology','geography','chinese'],['cell','body','arc'],['genes','civics'],['geography','earth','work'],['ecology','history'],['civics','history','english'],['history','geography','civics']];
 const list=after?sets[w]:prePlans[d]|| (light?['work','arc']:['arc','work','chinese']);
 return {light,after,items:list.map((k,i)=>({k,time:light?(i===0?7:6):i===0?12:10}))};
}
function metric(key,title,value,desc,color=''){
 return '<article class="card metric"><span class="tile '+color+'">'+icon(key)+'</span><div><span class="muted micro">'+title+'</span><strong>'+value+'</strong><span class="muted micro">'+desc+'</span></div></article>';
}
function progress(name,s){
 return '<div class="progress"><div class="row spread"><span>'+name+'</span><span class="muted">'+(s.n?s.p+'% · '+s.n+' 次':'待測驗')+'</span></div><div class="bar" role="progressbar" aria-label="'+name+'首次答對率" aria-valuenow="'+s.p+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+s.p+'%"></i></div></div>';
}
function home(){
 const t=day(), plan=getPlan(planDate), today=getPlan(t), rec=recommended();
 const nextToday=today.items.find(i=>!state.checks[t+':'+i.k]);
 const checked=plan.items.filter(i=>state.checks[planDate+':'+i.k]).length;
 const mid=remaining('2026-12-03'), cap=remaining('2027-05-15');
 const displayDate=dateLabel.format(new Date(planDate+'T12:00:00+08:00'));
 const due=Object.values(state.reviews).filter(r=>r.stage<5&&r.due<=t).length;
 const afterExam=examSwitch();
 const shortcuts=[
  ['study','主題講義','按科目查觀念和例題','study'],
  ['quiz','智慧測驗','依科目或單元開始作答','quiz'],
  ['review','錯題複習',due?due+' 題今天可以複習':'查看做過的錯題','review'],
  ['papers','歷屆整卷','原始題本、作答卡與評分','papers']
 ];
 main.innerHTML=`<section class="home-hero">
 <div class="home-start"><span class="home-phase">${afterExam?'第一至第四冊模考':'12/03–12/04 段考複習'}</span><h1>${nextToday?'今日複習':'今日任務已完成'}</h1>
 <p>${nextToday?topics[nextToday.k][1]+' · '+nextToday.time+' 分鐘':'推薦接著練習：'+topics[rec][1]}</p>
 <div class="row home-actions">${nextToday?btn(icon('play')+' 開始複習',topicLink(nextToday.k)+'/task-'+t,'primary'):btn('開啟推薦主題',topicLink(rec),'primary')}${afterExam?'':btn('段考教學與練習','quiz/term','home-secondary')}</div></div>
 <div class="home-deadlines" role="group" aria-label="考試倒數">
 ${metric('calendar','段考',afterExam?'已結束':mid>0?mid+' 天':'考試期間','12/03–12/04')}
 ${metric('quiz','會考',cap>0?cap+' 天':cap>=-1?'考試期間':'已結束','2027/05/15–16','teal')}</div></section>
 <div class="home-dashboard block"><section class="card home-plan" aria-labelledby="plan-heading"><div class="row spread"><h2 id="plan-heading">學習任務</h2><span class="muted micro">${plan.items.reduce((s,x)=>s+x.time,0)} 分鐘</span></div>
 <div class="plan-progress"><div class="row spread"><b>${displayDate}</b><span>${checked} / ${plan.items.length} 完成</span></div><progress max="${plan.items.length}" value="${checked}" aria-label="任務完成進度"></progress></div>
 <div class="row plan-dates" role="group" aria-label="切換任務日期"><button class="btn" id="prev-day">前一天</button><button class="btn" id="today" aria-pressed="${planDate===t}">今天</button><button class="btn" id="next-day">後一天</button></div>
 ${plan.items.map(({k,time},i)=>'<div class="task"><label for="task-'+i+'"><input type="checkbox" id="task-'+i+'" data-task="'+k+'" '+(state.checks[planDate+':'+k]?'checked':'')+'><span><b>'+topics[k][1]+'</b><small>'+groups[topicGroup(k)]+' · '+time+' 分鐘</small></span></label><a class="btn" aria-label="開啟'+topics[k][1]+'" href="#'+topicLink(k)+'/task-'+planDate+'">開啟</a></div>').join('')}
 ${planDate==='2026-12-03'?'<p class="muted micro">今晚先複習第二天要考的科目。請依學校考程調整順序。</p>':''}</section>
 <section class="home-shortcuts" aria-labelledby="shortcuts-heading"><h2 id="shortcuts-heading">快速開始</h2>
 ${shortcuts.map(([key,label,description,route])=>'<a class="card home-shortcut" href="#'+route+'"><span class="tile">'+icon(key)+'</span><span><strong>'+label+'</strong><small>'+description+'</small></span></a>').join('')}</section></div>
 <details class="card home-progress block"><summary>各科掌握度 <span class="muted micro">首次答對率</span></summary><div class="home-progress-grid">${Object.keys(groups).map(k=>progress(groups[k],stats(q=>topicGroup(q.topic)===k))).join('')}</div><div class="row spread block"><span>推薦複習 · ${topics[rec][1]}</span>${btn('開啟推薦主題',topicLink(rec))}</div></details>
 <details class="card block"><summary>段考範圍與會考日期</summary><p>數學 1-4～2-2、理化 2-2～3-4、國文第 4～6 課＋語文天地一、地科第 6 章、社會第 3～4 課。英文範圍尚未確認。</p><p>12 月 4 日 18:00 起切換至第一至第四冊模考複習。<a href="https://rb002.tcpa.edu.tw/p/404-1005-51386.php?Lang=zh-tw" target="_blank" rel="noopener">116 年會考日期公告</a></p></details>`;
 $('#prev-day').onclick=()=>{planDate=plus(planDate,-1);home();$('#prev-day').focus();};
 $('#next-day').onclick=()=>{planDate=plus(planDate,1);home();$('#next-day').focus();};
 $('#today').onclick=()=>{planDate=day();home();$('#today').focus();};
 $$('[data-task]').forEach(e=>e.onchange=()=>{const id=e.id,k=planDate+':'+e.dataset.task;if(e.checked)state.checks[k]=true;else delete state.checks[k];save();home();document.getElementById(id).focus();});
}
function render(){
 const {page,topic,detail}=currentRoute();
 $('#location').textContent=nav[page];
 $('#topdate').textContent=dateLabel.format(new Date());
 const navItem=k=>'<a class="nav-link" href="#'+k+'" '+(page===k?'aria-current="page"':'')+'>'+icon(k)+nav[k]+'</a>';
 $('#nav').innerHTML=Object.keys(nav).map(k=>(k==='math'?'<span class="nav-label">互動教室</span>':k==='quiz'?'<span class="nav-label">練習與紀錄</span>':'') +navItem(k)).join('');
 const quick=['home','study','quiz','review'];
 const mobileLabels={home:'首頁',study:'講義',quiz:'測驗',review:'錯題'};
 const quickLinks=quick.map(k=>'<a class="nav-link" href="#'+k+'" '+(page===k?'aria-current="page"':'')+'>'+icon(k)+mobileLabels[k]+'</a>');
 $('#mobile-nav').innerHTML=quickLinks.join('')+'<details><summary class="'+(quick.includes(page)?'':'contains-current')+'">'+icon('more')+'更多</summary><div class="mobile-menu">'+Object.keys(nav).filter(k=>!quick.includes(k)).map(navItem).join('')+'</div></details>';
 clearInterval(paperClock);
 if(page==='home')home();
 if(page==='study')studyRoom(topic,detail);
 if(page==='papers')papersRoom(topic,detail);
 if(page==='math')mathRoom(topic);
 if(page==='physics')physicsRoom(topic);
 if(page==='social')socialRoom(topic);
 if(page==='bio')bioRoom(topic);
 if(page==='quiz')quizRoom(topic);
 if(page==='review')reviewRoom();
 if(page==='settings')settingsRoom();
}
$('#skip-main').onclick=e=>{e.preventDefault();main.focus();};
const mobileNav=$('#mobile-nav');
mobileNav.onclick=e=>{if(e.target.closest('a'))$('details',mobileNav).open=false;};
document.addEventListener('click',e=>{
 const menu=$('details[open]',mobileNav);
 if(menu&&!mobileNav.contains(e.target))menu.open=false;
});
mobileNav.addEventListener('keydown',e=>{
 const menu=$('details[open]',mobileNav);
 if(e.key==='Escape'&&menu){menu.open=false;$('summary',menu).focus();}
});
