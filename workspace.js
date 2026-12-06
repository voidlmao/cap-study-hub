Object.assign(nav,{
 bank:'題庫', exam:'試卷與模考', progress:'學習紀錄',
 quiz:'單元測驗', review:'錯題筆記', atlas:'ATLAS 學習工具', settings:'備份與設定'
});
Object.assign(symbols,{bank:symbols.study,exam:symbols.papers,progress:symbols.calendar});

const mainNav = [['home','總覽'],['bank','題庫'],['exam','試卷'],['review','複習']];
const navGroups = [
 ['練習與複習',['quiz','papers','school-exams','tcool','progress']],
 ['講義與互動教室',['study','math','physics','bio','social']],
 ['其他工具',['atlas','settings']]
];

function renderNavigation(page,topic) {
 const active = ['quiz','study','math','physics','bio','social'].includes(page) ? 'bank'
  : ['papers','school-exams','tcool'].includes(page) ? 'exam'
   : ['progress','atlas'].includes(page) ? 'review' : page;
 const focused = page==='bank' && ['run','test'].includes(topic) || page==='school-exams' && Boolean(topic) ||
  page==='quiz' && Boolean(topic) && !['term','official-bank'].includes(topic) && !topic.startsWith('term-learn-');
 document.body.classList.toggle('focused',Boolean(focused));
 document.title = nav[page]+'｜會考自習室';
 const current = selected => selected ? ' aria-current="page"' : '';
 const navLink = (id, label=nav[id], selected=page===id) =>
  '<a class="nav-link" href="#'+id+'"'+current(selected)+'>'+icon(id)+label+'</a>';
 $('#primary-nav').innerHTML = mainNav.map(([id,label])=>'<a href="#'+id+'"'+current(active===id)+'>'+label+'</a>').join('');
 $('#nav').innerHTML = navGroups.map(([label,ids])=>'<span class="nav-label">'+label+'</span>'+ids.map(id=>navLink(id)).join('')).join('');
 $('#mobile-nav').innerHTML = mainNav.map(([id,label])=>navLink(id,label,active===id)).join('')+
  '<details><summary class="'+(mainNav.some(([id])=>id===active)?'':'contains-current')+'">'+icon('more')+'更多</summary>'+
  '<div class="mobile-menu">'+navGroups.flatMap(([,ids])=>ids.map(id=>navLink(id))).join('')+'</div></details>';
}

{
 const previous = render;
 render = function() {
  BankStudy.stopClock();
  const {page,topic,detail} = currentRoute();
  previous();
  if (page==='bank') BankStudy.bankRoom(topic,detail);
  if (page==='exam') BankStudy.examRoom();
  if (page==='progress') BankStudy.progressRoom();
  if (page==='review' && ['bank','saved'].includes(topic)) BankStudy.notebook(topic);
 };
}
