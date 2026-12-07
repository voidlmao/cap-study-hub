Object.assign(nav,{
 home:'首頁', practice:'練習', study:'教材', bank:'題庫', exam:'其他試卷與模考',
 papers:'歷屆試卷', progress:'學習紀錄', quiz:'單元測驗', review:'複習',
 atlas:'ATLAS 學習工具', settings:'設定'
});
Object.assign(symbols,{practice:symbols.quiz,bank:symbols.study,exam:symbols.papers,progress:symbols.calendar});

const mainNav = ['home','practice','study','review'];
const practicePages = ['bank','exam','papers','quiz','school-exams','tcool','atlas'];
const materialPages = ['math','physics','bio','social'];
const studySubjects = [['國文','國文'],['英語','英文'],['數學','數學'],['自然','自然'],['社會','社會']];
const displaySubject = subject => subject === '英文' ? '英語' : subject;
const backLink = (label,route) => '<a class="context-back" href="#'+route+'"><span aria-hidden="true">‹</span> '+label+'</a>';
const sectionLinks = items => '<ul class="section-links">'+items.map(([title,description,route])=>
 '<li><a href="#'+route+'"><span><strong>'+title+'</strong>'+(description?'<small>'+description+'</small>':'')+
 '</span><span class="section-arrow" aria-hidden="true">›</span></a></li>').join('')+'</ul>';

function renderNavigation(page,topic) {
 const active = practicePages.includes(page) ? 'practice' : materialPages.includes(page) ? 'study' : page==='progress' ? 'review' : page;
 const paper = page==='papers' && state.papers[topic];
 const bankDraft = page==='bank' && (topic==='run'||topic==='test') ? BankStudy.draft(topic==='test') : null;
 const unit = page==='quiz' && topic && !['term','official-bank'].includes(topic) && !topic.startsWith('term-learn-');
 const school = page==='school-exams' && schoolExamPapers.some(p=>p.id===topic);
 const focused = Boolean(bankDraft&&!bankDraft.done || paper&&!paper.submitted || unit || school&&!SchoolExams.isSubmitted(topic));
 document.body.classList.toggle('focused',focused);
 document.title = (page==='home'&&topic==='plan'?'學習計畫':nav[page])+'｜會考自習室';
 const navLink = (id,mobile) => '<a '+(mobile?'class="nav-link" ':'')+'href="#'+id+'"'+
  (id===active?' aria-current="'+(page===id&&!topic?'page':'location')+'"':'')+'>'+
  (mobile?icon(id):'')+nav[id]+'</a>';
 $('#primary-nav').innerHTML = mainNav.map(id=>navLink(id,false)).join('');
 $('#mobile-nav').innerHTML = mainNav.map(id=>navLink(id,true)).join('');
 $('#settings-link').innerHTML = icon('settings');
 const exit = $('#mode-exit');
 const isTimed = bankDraft?.mode==='exam' || paper?.deadline>0 || page==='quiz'&&topic==='mock';
 const isReview = bankDraft?.mode==='review' || bankDraft?.origin==='review' || topic==='due';
 exit.hidden = !focused;
 if (focused) {
  exit.href = '#'+(paper?'papers/'+topic.slice(0,3):school?'school-exams':isReview?'review':isTimed&&page==='bank'?'exam':'practice');
  exit.textContent = isTimed?'離開試卷':isReview?'返回複習':'返回練習';
  exit.onclick = isTimed ? event=>{if(!confirm('離開試卷？計時會繼續。'))event.preventDefault();} : null;
 }
}

const quickPracticeButton = label => '<button class="btn primary" id="quick-practice">'+label+'</button>';
function bindQuickPractice() {
 const button = $('#quick-practice');
 if (button) button.onclick = ()=>BankStudy.startQuickPractice('math',[],'review');
}

function dueTasks() {
 const bank = BankStudy.dueCount();
 const unit = Object.values(state.reviews).filter(r=>r.stage<intervals.length && r.due<=day()).length;
 return {bank,unit,total:bank+unit};
}

const dueReviewButton = () => '<button type="button" class="btn primary" id="start-bank-review">開始複習</button>';
function bindDueReview() {
 const button = $('#start-bank-review');
 if (button) button.onclick = ()=>BankStudy.startDueReview(button);
}

function savedPaper() {
 const candidates = Object.entries(state.papers).flatMap(([id,paper])=>{
  if (paper.submitted || paper.deadline>0 && paper.deadline<=Date.now()) return [];
  const [year,subject] = id.split('-');
  const index = paper.cursor ?? paper.answers.indexOf(null);
  return [{route:'papers/'+id,label:'繼續作答',title:year+' 年'+examSubjects[subject][0],
   position:paper.answers.every(Boolean)?'已作答 '+paper.answers.length+' 題，尚未交卷':'第 '+(index+1)+' 題，共 '+paper.answers.length+' 題',at:paper.lastActive||0}];
 });
 const school = SchoolExams.resumeDraft();
 if (school) candidates.push(school);
 return candidates.sort((a,b)=>b.at-a.at)[0];
}

function startRoom() {
 const due = dueTasks();
 const poolSize = BankStudy.quickCount();
 const hasHistory = state.attempts.length || Object.keys(state.learned).length || BankStudy.hasAttempts();
 const preferred = hasHistory ? topicGroup(recommended()) : '';
 const subject = BankStudy.quickCount(preferred) ? preferred : 'math';
 const count = subject==='math'?poolSize:BankStudy.quickCount(subject);
 main.innerHTML = '<div class="student-column"><section class="start-sheet" aria-labelledby="start-title">'+
  '<h1 id="start-title">'+(count?'今天先做 '+count+' 題':'開始練習')+'</h1><p id="start-description">'+
  (count?displaySubject(groups[subject])+'會考題，做完就能看解析。':'題庫暫時無法開始練習。')+'</p><div id="start-action">'+
  (count?quickPracticeButton('開始練習'):btn('前往題庫','bank','primary'))+'</div></section>'+
  '<div class="start-links">'+sectionLinks([['學習計畫','','home/plan'],['找教材','','study']])+'</div></div>';
 const button = $('#quick-practice');
 if (button) button.onclick = ()=>BankStudy.startQuickPractice(subject);
 const paper = savedPaper();
 if (!BankStudy.hasDraft()) {
  if (paper){showHomeAction({heading:'接著作答',description:paper.title+'，'+paper.position,label:paper.label,route:paper.route});return;}
  if (due.total) showHomeAction({heading:'今天有 '+due.total+' 題待複習',description:'再做一次答錯的題目。',label:'開始複習',route:'quiz/due',bankReview:due.bank>0});
  return;
 }
 const route = location.hash;
 BankStudy.resumeDrafts().then(drafts=>{
  if (route!==location.hash || !$('#start-title')) return;
  const draft = [...drafts,...(paper?[paper]:[])].sort((a,b)=>b.at-a.at)[0];
  if (draft) showHomeAction({heading:draft.label==='繼續練習'?'接著練習':'接著作答',
   description:draft.title+'，'+draft.position,label:draft.label,route:draft.route});
  else if (due.total) showHomeAction({heading:'今天有 '+due.total+' 題待複習',description:'再做一次答錯的題目。',label:'開始複習',route:'quiz/due',bankReview:due.bank>0});
 });
}

function showHomeAction({heading,description,label,route,bankReview}) {
 $('#start-title').textContent = heading;
 $('#start-description').textContent = description;
 const action = $('#start-action');
 const focused = action.contains(document.activeElement);
 action.innerHTML = bankReview ? dueReviewButton() : btn(label,route,'primary');
 bindDueReview();
 if (focused) $('a, button',action).focus();
}

function practiceRoom() {
 main.innerHTML = '<div class="student-column">'+header('練習','依科目開始，或直接找一份試卷。')+
  '<section aria-labelledby="practice-subjects"><h2 id="practice-subjects">選科練習</h2><div class="row subject-choices">'+
  studySubjects.map(([label,value])=>btn(label,'bank/subject/'+encodeURIComponent(value))).join('')+'</div></section>'+
  sectionLinks([['題庫','搜尋題目或選擇練習範圍','bank'],['歷屆試卷','依年度與科目練整份試卷','papers'],
   ['單元測驗','','quiz'],['其他試卷與模考','','exam']])+'</div>';
}

function reviewLanding() {
 const due = dueTasks();
 const bank = BankStudy.read();
 const hasMistakes = Object.keys(bank.reviews).length || Object.keys(state.reviews).length;
 main.innerHTML = '<div class="student-column">'+header('複習','')+
  '<section class="start-sheet review-start" aria-labelledby="review-today"><h2 id="review-today">'+
  (due.total?'今天有 '+due.total+' 題待複習':hasMistakes?'目前沒有到期的錯題':'還沒有錯題')+'</h2>'+
  '<p>'+(due.total?'再做一次答錯的題目。':hasMistakes?'你可以先看看之前答錯的題目。':'練習後，答錯的題目會出現在這裡。')+'</p>'+
  '<div class="row">'+(due.total?(due.bank?dueReviewButton():btn('開始複習','quiz/due','primary')):hasMistakes?
   btn('查看錯題',Object.keys(bank.reviews).length?'review/bank':'review/unit','primary'):quickPracticeButton('開始練習'))+'</div>'+
  (due.bank&&due.unit?'<p><a href="#quiz/due">複習單元錯題（'+due.unit+' 題）</a></p>':'')+'</section>'+
  sectionLinks([['題庫錯題','','review/bank'],['單元錯題','','review/unit'],['收藏題目','','review/saved'],['學習紀錄','','progress']])+'</div>';
 bindQuickPractice();
 bindDueReview();
}

const listScroll = new Map();
let viewedRoute = location.hash;
history.scrollRestoration = 'manual';
window.addEventListener('scroll',()=>{
 if (viewedRoute===location.hash) listScroll.set(viewedRoute,window.scrollY);
},{passive:true});
function restoreListScroll() {
 const route = location.hash;
 if (!/^#(?:bank(?:\/subject\/[^/]+)?|study\/(?:lessons|subject-[^/]+)|papers(?:\/\d+)?|review\/(?:bank|saved|unit))$/.test(route)) return;
 const saved = listScroll.get(route);
 if (saved) requestAnimationFrame(()=>{if(location.hash===route)window.scrollTo(0,saved);});
}

function focusHeading() {
 const heading = $('h1',main);
 if (!heading) {main.focus({preventScroll:true});return;}
 heading.setAttribute('tabindex','-1');
 heading.focus({preventScroll:true});
}

{
 const previous = render;
 render = function() {
  BankStudy.stopClock();
  const {page,topic,detail} = currentRoute();
  previous();
  if (page==='practice') practiceRoom();
  if (page==='bank') BankStudy.bankRoom(topic,detail);
  if (page==='exam') BankStudy.examRoom();
  if (page==='progress') BankStudy.progressRoom();
  if (page==='review' && ['bank','saved'].includes(topic)) BankStudy.notebook(topic);
 };
}
