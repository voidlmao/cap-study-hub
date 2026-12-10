const BankStudy = (() => {
 'use strict';

 const key = 'cap-question-bank-study-v1';
 const subjectNames = ['國文','英文','數學','自然','社會'];
 const subjectByGroup = {
  chinese:'國文', reading:'國文', english:'英文', math:'數學',
  nature:'自然', physics:'自然', bio:'自然', earth:'自然', society:'社會', social:'社會'
 };
 const examLabels = {official:'歷屆會考', school:'學校段考', midterm:'期中考', final:'期末考', mock:'模擬考', practice:'補充練習'};
 const blank = () => ({bookmarks:[], deferred:[], attempts:[], reviews:{}, round:null, examRound:null});
 const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 180 && !['__proto__','constructor','prototype'].includes(id);

 function validate(saved) {
  try {
   if (!saved || typeof saved !== 'object') return blank();
   return {
    bookmarks:Array.isArray(saved.bookmarks) ? saved.bookmarks.filter(validId) : [],
    deferred:Array.isArray(saved.deferred) ? [...new Set(saved.deferred.filter(validId))] : [],
    attempts:Array.isArray(saved.attempts) ? saved.attempts.filter(a => a && validId(a.id) && validDate(a.date) && typeof a.correct === 'boolean') : [],
    reviews:Object.fromEntries(Object.entries(saved.reviews || {}).filter(([id,r]) =>
     validId(id) && r && validDate(r.due) && Number.isInteger(r.stage) && r.stage >= 0 && r.stage <= intervals.length)),
    round:saved.round?.mode==='exam'?null:saved.round,
    examRound:saved.examRound ?? (saved.round?.mode==='exam'?saved.round:null)
   };
  } catch {
   return blank();
  }
 }

 let unstored;
 function read() {
  if (unstored) return structuredClone(unstored);
  try {return validate(JSON.parse(localStorage.getItem(key)));}
  catch {return blank();}
 }

 function write(data) {
  try {
   localStorage.setItem(key, JSON.stringify(data));
   unstored = null;
  } catch {
   unstored = structuredClone(data);
   note('瀏覽器目前無法儲存這筆學習紀錄。');
  }
  return data;
 }

 function toggleBookmark(id) {
  const data = read();
  const index = data.bookmarks.indexOf(id);
  if (index < 0) data.bookmarks.push(id);
  else data.bookmarks.splice(index,1);
  write(data);
  note(index < 0 ? '已加入收藏' : '已取消收藏');
  return index < 0;
 }

 function bookmarkButton(id, bookmarked, label = '收藏') {
  return '<button type="button" class="btn bookmark-control" data-bank-bookmark="'+escape(id)+'" aria-pressed="'+bookmarked+'">'+label+'</button>';
 }

 function bindBookmarks(onChange) {
  $$('[data-bank-bookmark]',main).forEach(button => {
   button.onclick = () => {
    const selected = toggleBookmark(button.dataset.bankBookmark);
    button.setAttribute('aria-pressed',String(selected));
    onChange?.(selected,button);
   };
  });
 }

 function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 }

 function richText(value) {
  const source = String(value ?? '');
  const math = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$)/g;
  return source.split(math).map((part,index) => {
   if (index % 2 === 0) return escape(part);
   const displayMode = part.startsWith('$$') || part.startsWith('\\[');
   const width = part.startsWith('$') && !displayMode ? 1 : 2;
   const expression = part.slice(width,-width);
   return '<span class="math'+(displayMode?' math-display':'')+'">'+
    (globalThis.katex?.renderToString(expression,{displayMode,throwOnError:false,output:'htmlAndMathml'}) ?? escape(expression))+'</span>';
  }).join('');
 }

 function url(value) {
  if (!value) return '';
  try {
   const address = new URL(value,document.baseURI);
   if (address.origin === location.origin || /^https?:$/.test(address.protocol) && address.hostname !== 'chatgpt.com') return address.href;
  } catch {}
  return '';
 }

 function sourceLink(label, value, className = 'btn') {
  const href = url(value);
  return href ? '<a class="'+className+'" href="'+escape(href)+'" target="_blank" rel="noopener noreferrer">'+label+' <span aria-hidden="true">↗</span></a>' : '';
 }

 function legacyRow(q, chapters) {
  const group = topics[q.topic]?.[0];
  const year = q.examYear || '';
  const topic = topics[q.topic]?.[1] || '';
  return {
   id:q.id, subject:subjectByGroup[q.examSubject] || subjectByGroup[group] || '未分類',
   topic, chapter:chapters.get(q.id) ?? '', year,
   officialCap:q.official && q.examYear && q.examSubject ? [String(q.examYear),q.examSubject] : null,
   reviewScope:lessons[q.topic]?.stage,
   examType:q.official ? 'official' : 'practice',
   number:q.paperView?.number ?? (q.official ? q.id.match(/(\d+)$/)?.[1] : null),
   title:q.official || topic, preview:q.prompt,
   search:[q.prompt,...q.choices],
   pdf:questionPdf(q), source:questionSource(q),
   getQuestion:() => ({...q, material:questionMaterial(q,{includePdf:false}), explanation:q.explain})
  };
 }

 function examTypeForPaper(paper) {
  if (paper.title.includes('模擬考')) return 'mock';
  if (paper.title.includes('期中考')) return 'midterm';
  if (paper.title.includes('期末考')) return 'final';
  return 'school';
 }

 function schoolRows() {
  return schoolExamPapers.flatMap(paper => paper.questions
   .filter(question => /^[ABCD]$/.test(question.answer) && question.parts.length > 0)
   .map(question => ({
    id:'school:'+paper.id+':'+question.number, subject:paper.subject, year:paper.year,
    grade:paper.grade, semester:paper.semester, school:paper.school,
    examType:examTypeForPaper(paper), number:question.number, title:paper.title,
    preview:question.text?.replace(/^\s*\(\s*\)\s*\d+[.、．]\s*/,'').trim() ?? '',
    source:paper.source, pdf:paper.paperUrl, answerSource:paper.answerUrl,
    getQuestion:() => ({
     prompt:'請依原始試題選出答案。', choices:['A','B','C','D'], originalOptions:true,
     answer:'ABCD'.indexOf(question.answer),
     material:schoolQuestionMaterial(paper,question)
    })
   })));
 }

 let legacyRows;
 function builtInRows() {
  if (legacyRows) return legacyRows;
  const chapters = new Map();
  for (const [key,set] of Object.entries(termSets)) {
   if (key === 'chinese-readings') continue;
   for (const id of set.ids) if (!qById.get(id)?.official) chapters.set(id,set.title);
  }
  legacyRows = [...questions.map(q => legacyRow(q,chapters)), ...schoolRows()];
  return legacyRows;
 }

 async function importedRows() {
  return globalThis.CAPDataset.rows();
 }

 let catalogCache;
 async function catalog() {
  if (catalogCache) return catalogCache;
  const rows = builtInRows();
  try {
   catalogCache = {rows:[...rows,...await importedRows()],incomplete:false};
   return catalogCache;
  } catch {
   return {rows,incomplete:true};
  }
 }

 function combinedActivity(data = read()) {
  const rows = new Map(builtInRows().map(row => [row.id,row]));
  const legacy = state.attempts.filter(a => a.first).map(a => ({
   ...a, subject:rows.get(a.id)?.subject, topic:rows.get(a.id)?.topic
  }));
  return [...legacy,...data.attempts];
 }

 function dueCount() {
  return Object.values(read().reviews).filter(r => r.stage < intervals.length && r.due <= day()).length;
 }

 function dueRows(rows, reviews) {
  const today = day();
  return rows.filter(row=>{
   const review = reviews[row.id];
   return review && review.stage < intervals.length && review.due <= today;
  }).sort((a,b)=>reviews[a.id].due.localeCompare(reviews[b.id].due));
 }

 async function startDueReview(button) {
  button.disabled = true;
  const {rows} = await catalog();
  if (!button.isConnected) return;
  button.disabled = false;
  const ids = dueRows(rows,read().reviews).slice(0,30).map(row=>row.id);
  if (ids.length) startRound(ids,'review');
  else note('目前沒有可開始的到期錯題。');
 }

 function updateReview(data, row, correct, reviewing) {
  const previous = data.reviews[row.id];
  if (!correct) {
   data.reviews[row.id] = {due:plus(day(),intervals[0]),stage:0};
  } else if (reviewing && previous) {
   const stage = Math.min(previous.stage+1,intervals.length);
   const wait = stage < intervals.length ? intervals[stage]-intervals[stage-1] : 0;
   data.reviews[row.id] = {due:plus(day(),wait),stage};
  }
 }

 function recordBank(data,row,selected,answer,reviewing) {
  const correct = selected === answer;
  data.attempts.push({id:row.id,date:day(),correct,choice:selected,subject:row.subject,topic:row.topic || row.chapter || ''});
  data.deferred = data.deferred.filter(id=>id!==row.id);
  updateReview(data,row,correct,reviewing);
 }

 function startRound(ids, mode, options = {}) {
  if (!ids.length) return;
  const data = read();
  const isExam = mode==='exam';
  const existing = draft();
  if (!isExam && existing && !existing.done && !options.replace) {
   const dialog = document.createElement('dialog');
   dialog.setAttribute('aria-labelledby','round-replace-title');
   dialog.innerHTML = '<h2 id="round-replace-title">開始新練習？</h2><p>目前的練習進度會被取代，已作答紀錄會保留。</p>'+
    '<form method="dialog" class="row block"><button class="btn" value="resume" autofocus>繼續原本的練習</button>'+
    '<button class="btn primary" value="replace">開始新練習</button></form>';
   main.append(dialog);
   dialog.onclose = () => {
    dialog.remove();
    if (dialog.returnValue==='replace') startRound(ids,mode,{...options,replace:true});
    if (dialog.returnValue==='resume') location.hash='bank/run';
   };
   dialog.showModal();
   return;
  }
  data[isExam?'examRound':'round'] = {
   token:globalThis.crypto?.randomUUID?.() ?? String(Date.now()),
   ids:[...new Set(ids)], mode, index:0, choices:{}, results:{}, flags:[],
   deadline:options.minutes ? Date.now()+options.minutes*60_000 : 0,
   done:false, endedBy:'', lastActive:Date.now(), origin:['review','daily'].includes(options.origin)?options.origin:'practice'
  };
  write(data);
  const route = isExam?'bank/test':'bank/run';
  if (location.hash === '#'+route) renderRound();
  else location.hash = route;
 }

 function draft(isExam = false) {
  return readRound(read(),isExam);
 }

 function hasDraft() {
  return [draft(),draft(true)].some(round=>round && !round.done);
 }

 async function resumeDrafts() {
  const drafts = [draft(),draft(true)].filter(round=>round && !round.done);
  if (!drafts.length) return [];
  let rows = new Map(builtInRows().map(row=>[row.id,row]));
  if (drafts.some(round=>round.ids.some(id=>!rows.has(id)))) rows=new Map((await catalog()).rows.map(row=>[row.id,row]));
  return drafts.flatMap(round=>{
   if (round.mode==='exam' && round.deadline<=Date.now() || round.ids.some(id=>!rows.has(id))) return [];
   const row = rows.get(round.ids[round.index]), exam = round.mode==='exam';
   return [{route:exam?'bank/test':'bank/run',label:exam?'繼續作答':'繼續練習',title:displaySubject(row.subject),
    position:'第 '+(round.index+1)+' 題，共 '+round.ids.length+' 題',at:round.lastActive||0}];
  });
 }

 function quickRows(group = 'math') {
  const subject = subjectByGroup[group];
  if (!subject) return [];
  return builtInRows().filter(row=>{
   if (row.examType!=='official'||row.subject!==subject) return false;
   const question = qById.get(row.id);
   if (!question?.explain || question.passage || question.paperView && question.paperView.page!==question.paperView.context) return false;
   const answer = question.answer;
   if (!Number.isInteger(answer)||answer<0||answer>=question.choices.length) return false;
   const key = paperKeys[question.examYear]?.[question.examSubject];
   return !key || key[Number(row.number)-1]===letter(answer);
  });
 }

 function quickCount(group) {
  return Math.min(3,quickRows(group).length);
 }

 function startQuickPractice(group = 'math', previous = [], origin = 'practice') {
  const pool = quickRows(group);
  const ids = [...pool.filter(row=>!previous.includes(row.id)),...pool.filter(row=>previous.includes(row.id))]
   .slice(0,3).map(row=>row.id);
  if (ids.length) startRound(ids,'practice',{origin});
 }

 function shuffle(rows) {
  const copy = [...rows];
  for (let i = copy.length - 1; i > 0; i--) {
   const j = Math.floor(Math.random() * (i + 1));
   [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
 }

 function optionList(values, fallback) {
  return '<option value="">'+fallback+'</option>'+values.map(([value,name])=>'<option value="'+escape(value)+'">'+escape(name)+'</option>').join('');
 }

 function uniqueOptions(rows, key) {
  return [...new Set(rows.map(row => String(row[key] ?? '')).filter(Boolean))]
   .sort((a,b) => a.localeCompare(b,'zh-TW',{numeric:true})).map(value => [value,value]);
 }

 function metadata(row) {
  return [
   examLabels[row.examType] || row.examType, displaySubject(row.subject), row.year && (row.examType === 'official' ? row.year+' 年' : row.year+' 學年度'),
   row.grade && row.grade+' 年級', row.volume ? '第 '+row.volume+' 冊' : row.reviewScope==='第 1～4 冊' ? '第 1～4 冊複習' : '', row.school, row.number && '第 '+row.number+' 題',
   officialPassRate(row)!==null && '官方通過率 '+officialPassRate(row)+'%'
  ].filter(Boolean).map(escape).join(' · ');
 }

 function sourceMatches(row,type) {
  const selected=Object.hasOwn(examLabels,type)?type:'official';
  return row.examType===selected || selected==='school' && ['midterm','final'].includes(row.examType);
 }

 function loading(label) {
  main.innerHTML = header(label,'') + '<p class="bank-loading" role="status">載入中…</p>';
 }

 function sourceNotice(incomplete) {
  return incomplete ? '<p class="bank-notice" role="status">部分題庫載入失敗。重新載入此頁可再試一次。</p>' : '';
 }

 function volumeMatches(row,value) {
  if (!value) return true;
  if (value !== '1-4') return String(row.volume) === value;
  return row.volume ? Number(row.volume) >= 1 && Number(row.volume) <= 4 : row.reviewScope === '第 1～4 冊';
 }


 function officialPassRate(row) {
  if (row.examType!=='official' || !/^[1-9]\d*$/.test(String(row.number))) return null;
  const stats=globalThis.CAPOfficialItemRates;
  const match=/^import:([a-z0-9-]+):([1-9]\d*)$/.exec(row.id || '');
  const identity=row.officialCap || (match && String(row.number)===match[2] && Object.hasOwn(stats?.regularPackages||{},match[1]) ? stats.regularPackages[match[1]] : null);
  if (!Array.isArray(identity) || identity.length!==2) return null;
  const [year,subject]=identity;
  const v=stats?.years?.[year]?.rates?.[subject]?.[String(row.number)];
  return Number.isFinite(v) && v>=0 && v<=100 ? v : null;
 }
 function dailyUnit(row) {
  const extra=globalThis.CAPOfficialItemRates?.units;
  const known=extra && Object.hasOwn(extra,row.id) ? extra[row.id] : '';
  const label=String(known || row.topic || row.chapter || '').normalize('NFKC').trim().replace(/\s+/g,' ');
  if (/整卷題$/.test(label)) return '';
  return label;
 }
 function dailyQuestionOrder(rows, subject, unit = '', answered = new Set(), deferred = new Set()) {
  const pool = [...new Map(rows.filter(row => row.subject===subject && row.examType==='official' && (!unit || dailyUnit(row)===unit))
    .map(row=>[row.id,row])).values()];
  const compare = (a,b)=>(officialPassRate(b)??-1)-(officialPassRate(a)??-1) ||
   Number(a.year||0)-Number(b.year||0) || Number(a.number||0)-Number(b.number||0) ||
   a.id.localeCompare(b.id);
  const touched = pool.filter(row=>answered.has(row.id)).length;
  const postponed = pool.filter(row=>!answered.has(row.id)&&deferred.has(row.id)).length;
  const unanswered = pool.filter(row=>!answered.has(row.id)&&!deferred.has(row.id)).sort(compare);
  return {pool, questions:unit ? unanswered : unanswered.slice(0,Math.max(0,5-touched)), touched, postponed};
 }

 async function dailyRoom() {
  loading('今日分單元練習');
  const route = location.hash;
  const {rows,incomplete} = await catalog();
  if (route!==location.hash) return;
  const covered = new Set(combinedActivity().filter(a=>a.date===day()).map(a=>a.id));
  const deferred = new Set(read().deferred);
  const planKey = 'cap-daily-units:'+day();
  const units = readSession(planKey,{}) || {};
  const escapeData = value=>escape(String(value));
  const dataSources=Object.entries(globalThis.CAPOfficialItemRates?.years||{});
  const writingBooklets = Object.keys(officialMaterials).sort((a,b)=>Number(b)-Number(a)).flatMap(year=>{
   const row=officialMaterials[year].writing?.find(([name])=>name==='寫作題本');
   return row ? [{year, url:row[1]}] : [];
  }).slice(0,5);
  main.innerHTML = '<div class="student-column">'+backLink('返回練習','practice')+
   header('今日分單元練習','每天目標 30 題，六科各 5 題。選了今天上課的單元，就做完題庫中已歸類的該單元歷屆原題，不限 5 題。')+
   sourceNotice(incomplete)+btn('稍後再做（'+deferred.size+' 題）','review/later')+'<p class="muted">同單元跨年度合併，依會考官方通過率由高到低（簡單到困難）。沒接到通過率的題排最後；未分類題不會默認歸入任何單元。</p>'+
   (dataSources.length?'<details><summary>官方通過率資料來源（'+dataSources[0][0]+'～'+dataSources.at(-1)[0]+' 年正式場）</summary><ul>'+dataSources.map(([year,entry])=>'<li>'+sourceLink(year+' 年各題通過率',entry.source)+'</li>').join('')+'</ul></details>':'')+
   subjectNames.map(subject=>{
    const unique = [...new Set(rows.filter(row=>row.subject===subject&&row.examType==='official').map(dailyUnit).filter(Boolean))]
     .sort((a,b)=>a.localeCompare(b,'zh-TW'));
    return '<section class="card block" data-daily-subject="'+escapeData(subject)+'"><h2>'+displaySubject(subject)+'</h2>'+
     '<label>今日單元 <select data-daily-unit><option value="">不限單元（每日 5 題）</option>'+
     unique.map(unit=>'<option value="'+escapeData(unit)+'" '+(units[subject]===unit?'selected':'')+'>'+escapeData(unit)+'</option>').join('')+
     '</select></label><p data-daily-status class="muted" role="status"></p><button type="button" class="btn primary" data-daily-start>開始練習</button></section>';
   }).join('')+
   '<section class="card block"><h2>作文</h2><p>五個歷屆寫作題本，按課堂單元選題，可先做審題、列綱或段落練習；不必當天寫五篇全文。作文不以選擇題自動判分。</p>'+
   '<ol>'+writingBooklets.map(o=>'<li>'+sourceLink(o.year+' 年官方寫作題本',o.url)+'</li>').join('')+'</ol>'+
   '<p>'+sourceLink('官方寫作測驗評分規準（零至六級分）','https://cap.rcpet.edu.tw/exam3-1.html')+'</p>'+
   btn('寫作策略與單元','study/writing-guide')+'</section></div>';
  $$('[data-daily-subject]',main).forEach(section=>{
   const subject = section.dataset.dailySubject;
   const control = $('[data-daily-unit]',section);
   const status = $('[data-daily-status]',section);
   const action = $('[data-daily-start]',section);
   function update() {
    const {pool,questions,touched,postponed}=dailyQuestionOrder(rows,subject,control.value,covered,deferred);
    const unknown = questions.filter(row=>officialPassRate(row)===null).length;
    status.textContent = control.value ? '本單元 '+pool.length+' 題，今天已做 '+touched+' 題，還有 '+questions.length+' 題。'
     : '今日已做 '+touched+' 題，目標 5 題，這次安排 '+questions.length+' 題。';
    if (postponed) status.textContent+=' 有 '+postponed+' 題保留在「稍後再做」，未計入完成。';
    if (unknown) status.textContent+=' 本次 '+unknown+' 題未接到官方通過率，排在最後。';
    action.disabled = !questions.length;
    action.textContent=control.value?'做完本單元（'+questions.length+' 題）':'開始每日練習（'+questions.length+' 題）';
    action.onclick=()=>startRound(questions.map(row=>row.id),'practice',{origin:'daily'});
   }
   control.onchange=()=>{units[subject]=control.value;writeSession(planKey,units);update();};
   update();
  });
 }

 const perPage = 12;
 async function bankRoom(topic,detail) {
  if(topic==='daily'){dailyRoom();return;}
  if (topic === 'run' || topic === 'test') { renderRound(); return; }
  const route = location.hash;
  loading('題庫');
  const {rows,incomplete} = await catalog();
  if (location.hash !== route) return;
  const focusWasOnLoading = main.contains(document.activeElement);
  const current = draft();
  main.innerHTML = backLink('返回練習','practice')+header('題庫','預設只顯示歷屆會考原題；校內題與補充題分開選看。')+
   (incomplete?'<div class="row bank-notice" role="status">部分題庫載入失敗。<button class="btn" id="bank-retry-list">重試</button></div>':'')+
   (current && !current.done ? '<p class="bank-resume">'+btn('繼續練習','bank/run')+'</p>' : '')+
   '<form class="bank-filter" id="bank-filter" aria-label="題庫篩選"><div class="bank-simple">'+
   '<label class="select">科目<select name="subject">'+optionList(studySubjects.map(([label,value])=>[value,label]),'全部科目')+'</select></label>'+
   '<label class="select bank-search">搜尋題目或主題<input id="bank-search" name="query" type="search" placeholder="例如：圓周角、115 年"></label></div>'+
   '<details class="bank-advanced"><summary>更多篩選</summary><div class="bank-filter-grid">'+
   '<label class="select">冊別<select name="volume">'+optionList([['1-4','第一至第四冊'],...Array.from({length:6},(_,i)=>[i+1,'第 '+(i+1)+' 冊'])],'全部冊別')+'</select></label>'+
   '<label class="select">題目來源<select name="examType">'+Object.entries(examLabels).map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('')+'</select></label>'+
   '<label class="select">年級<select name="grade">'+optionList([7,8,9].map(n=>[n,n+' 年級']),'全部年級')+'</select></label>'+
   '<label class="select">學期<select name="semester">'+optionList([['1','上學期'],['2','下學期']],'全部學期')+'</select></label>'+
   '<label class="select">年度<select name="year">'+optionList(uniqueOptions(rows,'year'),'全部年度')+'</select></label>'+
   '<label class="select">章節<select name="chapter"></select></label>'+
   '<label class="select">主題<select name="topic"></select></label>'+
   '<label class="select">學校<select name="school">'+optionList(uniqueOptions(rows,'school'),'全部學校')+'</select></label>'+
   '<label class="bank-check"><input type="checkbox" name="bookmarked">只顯示已收藏</label>'+
   '</div><div class="row bank-filter-actions"><button class="btn" type="submit">套用篩選</button></div></details>'+
   '<div class="row bank-filter-actions" id="bank-reset" hidden><button class="btn" type="reset">清除篩選</button></div></form>'+
   '<section class="bank-results" aria-labelledby="bank-results-heading"><div class="row spread bank-results-head"><div><h2 id="bank-results-heading" tabindex="-1">題目</h2><p class="muted micro" id="bank-count" role="status"></p></div>'+
   '<button class="btn primary" id="bank-start-five"></button></div>'+
   '<details class="bank-advanced bank-settings" id="bank-settings"><summary>練習設定</summary><div class="row">'+
   '<label class="select bank-limit">題數<select id="bank-limit" aria-label="練習題數"><option selected>5</option><option>10</option><option>20</option><option>30</option></select></label>'+
   '<button class="btn" id="bank-in-order">依序練習</button><button class="btn" id="bank-random">隨機練習</button></div></details>'+
   '<div id="bank-list"></div><div id="bank-pager"></div></section>';
  const retry = $('#bank-retry-list');
  if (retry) retry.onclick = ()=>{bankRoom(topic,detail);focusHeading();};
  if (focusWasOnLoading) focusHeading();

  const form = $('#bank-filter'), controls = form.elements, search = $('#bank-search');
  const filterKey = 'question-bank-filters'+(topic?':'+topic+(detail?':'+detail:''):'');
  const preference = readSession(filterKey, {});
  controls.examType.value = 'official';
  Object.entries(preference).forEach(([name,value]) => {
   if (name === 'bookmarked') controls.bookmarked.checked = Boolean(value);
   else if (controls[name]) controls[name].value = value;
  });
  if (!Object.hasOwn(examLabels,controls.examType.value)) controls.examType.value='official';
  if (topic === 'subject' && !Object.hasOwn(preference,'subject')) {
   try { controls.subject.value = decodeURIComponent(detail || ''); } catch {}
  }
  if (topic === 'saved') {
   $('details',form).open = true;
   if (!Object.hasOwn(preference,'bookmarked')) controls.bookmarked.checked = true;
  }

  function related(preferred = {}) {
   const scoped = rows.filter(row => (!controls.subject.value || row.subject === controls.subject.value) && volumeMatches(row,controls.volume.value) && sourceMatches(row,controls.examType.value));
   for (const field of ['chapter','topic']) {
    const selected = preferred[field] ?? controls[field].value;
    controls[field].innerHTML = optionList(uniqueOptions(field==='topic'?scoped.map(row=>({...row,topic:dailyUnit(row)})):scoped,field),'全部'+(field === 'chapter' ? '章節' : '主題'));
    if ([...controls[field].options].some(option=>option.value===selected)) controls[field].value = selected;
   }
  }

  let offset = 0;
  let matches = [];
  function apply() {
   const settings = Object.fromEntries(new FormData(form));
   settings.bookmarked = controls.bookmarked.checked?'on':'';
   writeSession(filterKey,settings);
   const terms = String(settings.query || '').normalize('NFKC').toLocaleLowerCase('zh-TW').trim().split(/\s+/).filter(Boolean);
   const bookmarks = new Set(read().bookmarks);
   matches = rows.filter(row => {
    if (settings.bookmarked && !bookmarks.has(row.id)) return false;
    if (!volumeMatches(row,settings.volume)) return false;
    if (['subject','topic','chapter','grade','semester','year','school'].some(field=>settings[field] && String(field==='topic'?dailyUnit(row):row[field]??'') !== settings[field])) return false;
    if (!sourceMatches(row,settings.examType)) return false;
    if (!terms.length) return true;
    const haystack = [metadata(row),row.title,row.preview,row.topic,row.chapter,...row.search ?? []].join(' ').normalize('NFKC').toLocaleLowerCase('zh-TW');
    return terms.every(term => haystack.includes(term));
   });
   if(settings.examType==='official'&&settings.topic) matches.sort((a,b)=>(officialPassRate(b)??-1)-(officialPassRate(a)??-1)||Number(a.year||0)-Number(b.year||0)||Number(a.number||0)-Number(b.number||0));
   offset = 0;
   display();
  }

  function display() {
   const bookmarks = new Set(read().bookmarks);
   const count = matches.length;
   $('#bank-count').textContent = count+' 題'+(count > perPage ? '，目前顯示 '+(offset+1)+'–'+Math.min(offset+perPage,count)+' 題' : '');
   for (const id of ['#bank-in-order','#bank-random','#bank-limit']) $(id).disabled = !count;
   const start = $('#bank-start-five');
   start.hidden = !count;
   start.textContent = '開始 '+Math.min(count,5)+' 題';
   $('#bank-settings').hidden = !count;
   const scope = ['subject','volume','examType','year','grade','semester','chapter','topic','school'].flatMap(name=>{
    const input = controls[name];
    return input.value?[input.selectedOptions[0].textContent]:[];
   });
   if (controls.bookmarked.checked) scope.push('已收藏');
   if (scope.length) $('#bank-count').textContent += '｜'+scope.join('、');
   $('#bank-reset').hidden = !count || !(scope.length || search.value.trim());
   $('#bank-list').innerHTML = count
    ? '<ol class="bank-list" start="'+(offset+1)+'">'+matches.slice(offset,offset+perPage).map(row => '<li><div><p class="bank-meta">'+metadata(row)+'</p>'+
      '<h3>'+escape(row.title || row.topic || '試題')+'</h3>'+(row.preview && row.preview!==row.title ? '<p class="bank-preview">'+escape(row.preview)+'</p>' : '')+
      '</div><div class="row bank-row-actions">'+bookmarkButton(row.id,bookmarks.has(row.id))+
      '<button class="btn" data-bank-start="'+escape(row.id)+'" aria-label="開始練習 '+escape(row.title || row.topic || '試題')+(row.number&&!row.title?.includes('第 '+row.number+' 題')?'第 '+escape(row.number)+' 題':'')+'">練習這題</button></div></li>').join('')+'</ol>'
    : '<p class="bank-empty">找不到符合條件的題目。 <button class="btn" type="reset" form="bank-filter">清除篩選</button></p>';
   $('#bank-pager').innerHTML = count > perPage ? '<div class="row bank-pager" aria-label="搜尋結果分頁"><button class="btn" data-bank-page="-1" '+(offset===0?'disabled':'')+'>上一頁</button><span>第 '+(offset/perPage+1)+' / '+Math.ceil(count/perPage)+' 頁</span><button class="btn" data-bank-page="1" '+(offset+perPage>=count?'disabled':'')+'>下一頁</button></div>' : '';
   bindBookmarks(selected=>{
    if (!selected && controls.bookmarked.checked) {
     apply();
     $('#bank-results-heading').focus();
    }
   });
   $$('[data-bank-start]',main).forEach(b=>b.onclick=()=>startRound([b.dataset.bankStart],'practice'));
   $$('[data-bank-page]',main).forEach(b=>b.onclick=()=>{
    offset += Number(b.dataset.bankPage)*perPage;
    display();
    const pager = $('#bank-pager');
    ($('button:not(:disabled)',pager) || pager).focus({preventScroll:true});
    $('#bank-results-heading').scrollIntoView({block:'start'});
   });
  }

  let searchTimer;
  const runFiltered = (random,limit = Number($('#bank-limit').value)) => {
   clearTimeout(searchTimer);
   apply();
   const pool = random ? shuffle(matches) : matches;
   startRound(pool.slice(0,limit).map(row=>row.id),'practice');
  };
  $('#bank-start-five').onclick=()=>runFiltered(false,5);
  $('#bank-in-order').onclick=()=>runFiltered(false);
  $('#bank-random').onclick=()=>runFiltered(true);
  form.onsubmit = event => {event.preventDefault();clearTimeout(searchTimer);apply();};
  form.onchange = event => {
   if (event.target === search) return;
   if ([controls.subject,controls.volume,controls.examType].includes(event.target)) related();
   apply();
  };
  form.onreset = event => {
   event.preventDefault();
   search.value = '';
   for (const control of form.querySelectorAll('select')) control.value = '';
   controls.bookmarked.checked = false;
   controls.examType.value='official';
   related();
   apply();
   search.focus();
  };
  search.oninput = () => {clearTimeout(searchTimer);searchTimer=setTimeout(()=>{if(form.isConnected)apply();},160);};
  related(preference);
  apply();
  if (controls.examType.value!=='official' || ['volume','year','grade','semester','chapter','topic','school'].some(name=>controls[name].value)) $('details',form).open=true;
  restoreListScroll();
 }

 let roundClock;
 let roundRender = 0;
 let scoringRound = false;

 function stopClock() {
  clearInterval(roundClock);
  roundRender++;
 }

 function readRound(data,isExam = false) {
  const r = data[isExam?'examRound':'round'];
  if (!r || !Array.isArray(r.ids) || !r.ids.length || r.ids.some(id=>!validId(id)) ||
   !['practice','review','exam'].includes(r.mode) || !Number.isInteger(r.index) || !r.ids[r.index] ||
   !r.choices || !r.results || !Array.isArray(r.flags)) return null;
  return r;
 }

 async function finishExam(rows, expired = false) {
  const round = readRound(read(),true);
  if (!round || round.done || scoringRound) return;
  scoringRound = true;
  const route = location.hash;
  const submit = $('#bank-exam-submit');
  if (submit) submit.disabled = true;
  try {
   const answered = round.ids.filter(id=>Number.isInteger(round.choices[id]));
   const keys = await Promise.all(answered.map(async id=>[id,(await rows.get(id).getQuestion()).answer]));
   if (location.hash !== route) return;
   const data = read();
   if (data.examRound?.token!==round.token || data.examRound?.done) {renderRound();return;}
   for (const [id,answer] of keys) {
    round.results[id] = round.choices[id] === answer;
    recordBank(data,rows.get(id),round.choices[id],answer,false);
   }
   round.done = true;
   round.endedBy = expired ? 'time' : 'submitted';
   data.examRound = round;
   write(data);
   renderRound();
  } catch {
   note('目前無法完成評分，請再試一次。');
   if (submit?.isConnected) submit.disabled = false;
  } finally {
   scoringRound = false;
  }
 }

 function questionContent(row, question) {
  const passage = question.passage ? '<details class="bank-passage" open><summary>題組資料</summary><div class="question-passage">'+richText(question.passage)+'</div></details>' : '';
  const assets = (Array.isArray(question.assets) ? question.assets : []).map(asset=>{
   const src = url(asset?.url);
   return src ? '<figure class="bank-asset"><img src="'+escape(src)+'" loading="lazy" decoding="async" alt="'+escape(asset.alt)+'"></figure>' : '';
  }).join('');
  const paper = row.localPaper ? '<div id="local-paper" class="local-paper"></div>' : sourceLink('查看原始題本',row.pdf,'bank-source');
  const prompt = row.localPaper ? '請閱讀題本第 '+row.number+' 題，再選擇答案。' : question.prompt;
  return passage+'<h2 id="bank-prompt" tabindex="-1" class="bank-prompt">'+richText(prompt)+'</h2>'+
   (row.id.startsWith('import:')?'':question.material || '')+assets+paper+sourceLink('題目來源',row.source,'bank-source');
 }

 function deferPractice(active, newest, id) {
  if (!newest.deferred.includes(id)) newest.deferred.push(id);
  delete active.choices[id];
  if (active.index===active.ids.length-1) active.done=true;
  else active.index++;
 }

 function choicesMarkup(question, selected, revealed) {
  return '<fieldset class="bank-choices"><legend class="visually-hidden">選擇答案</legend>'+
   question.choices.map((choice,index) => {
    const label = '<b class="letter">'+letter(index)+'</b>'+(question.originalOptions?'':' <span>'+richText(choice)+'</span>');
    return '<label class="bank-choice" data-correct="'+(revealed&&index===question.answer)+'"><input type="radio" name="answer" value="'+index+'" '+(selected===index?'checked ':'')+(revealed?'disabled':'')+'><span>'+label+'</span></label>';
   }).join('')+'</fieldset>';
 }

 function feedback(row, question, selected) {
  const correct = selected === question.answer;
  return '<section id="bank-feedback" tabindex="-1" class="feedback bank-feedback"><h3 class="'+(correct?'success':'incorrect')+'">'+
   (correct?'答對了':selected===undefined?'未作答':'這題答錯了')+'</h3><p>正確答案 '+letter(question.answer)+
   (question.originalOptions?'':' · '+richText(question.choices[question.answer]))+'</p>'+
   (question.explanation?'<p>'+richText(question.explanation)+'</p>':'')+sourceLink('原始答案',row.answerSource,'bank-source')+PrivateHandbook.link(PrivateHandbook.key(row))+'</section>';
 }

 function examNavigator(round) {
  return '<section class="bank-nav-sheet" aria-label="作答卡"><h2>作答卡</h2><p class="muted micro">已作答 '+Object.keys(round.choices).length+' / '+round.ids.length+' 題</p>'+
   '<div class="bank-numbers">'+round.ids.map((id,i)=>{
    const flags = round.flags.includes(id);
    const state = Number.isInteger(round.choices[id]) ? '已作答' : '未作答';
    return '<button class="btn bank-number" type="button" data-bank-goto="'+i+'" aria-label="第 '+(i+1)+' 題，'+state+(flags?'，已標記':'')+'" '+
     (i===round.index?'aria-current="step" ':'')+'data-answered="'+(state==='已作答')+'" data-flagged="'+flags+'">'+(i+1)+(flags?'<span aria-hidden="true"> •</span>':'')+'</button>';
   }).join('')+'</div></section>';
 }

 async function renderRound(focusPrompt = false) {
  stopClock();
  const generation = roundRender;
  const route = location.hash;
  const stillHere = () => location.hash === route && generation === roundRender;
  const isExam = route === '#bank/test';
  const data = read(), round = readRound(data,isExam);
  if (!round) {
   main.innerHTML = isExam ? header('計時模擬','從試卷頁面選擇範圍後開始。')+btn('前往試卷','exam','primary') : header('逐題作答','從題庫選擇題目開始。')+btn('前往題庫','bank','primary');
   return;
  }
  const label = isExam ? '計時模擬' : round.mode === 'review' ? '間隔複習' : '逐題練習';
  const close = isExam ? 'exam' : round.origin==='daily' ? 'bank/daily' : (round.mode==='review'||round.origin==='review')?'review':'practice';
  const routeHadFocus = main.contains(document.activeElement);
  const rows = new Map((await catalog()).rows.map(row=>[row.id,row]));
  if (!stillHere()) return;
  if (round.ids.some(id=>!rows.has(id))) {
   main.innerHTML = header(label,'這組題目已更新，或目前無法載入。')+btn('前往題庫','bank','primary')+' <button class="btn" id="bank-retry">再試一次</button>';
   $('#bank-retry').onclick = () => renderRound();
   return;
  }
  if (round.done) { summary(round,rows,close,label); return; }
  if (isExam && round.deadline <= Date.now()) {
   main.innerHTML = header(label,'時間到，正在評分。')+'<button class="btn" id="bank-exam-submit">重新評分</button>';
   $('#bank-exam-submit').onclick = () => finishExam(rows,true);
   await finishExam(rows,true);
   return;
  }
  const id = round.ids[round.index], row = rows.get(id);
  let question;
  try {
   question = await row.getQuestion();
   if (!question?.choices?.length || !Number.isInteger(question.answer) || question.answer<0 || question.answer>=question.choices.length) throw Error('missing question');
  } catch {
   if (!stillHere()) return;
   main.innerHTML = header(label,'這題目前無法載入。')+btn('返回',close)+' <button class="btn" id="bank-retry">再試一次</button>';
   $('#bank-retry').onclick = () => renderRound();
   return;
  }
  if (!stillHere()) return;
  const selected = round.choices[id], revealed = Object.hasOwn(round.results,id);
  const answered = isExam ? Object.keys(round.choices).length : Object.keys(round.results).length;
  main.innerHTML = '<div class="bank-round-head question"><div class="row spread"><span class="muted micro">'+label+'</span>'+(isExam?'<strong class="bank-clock" id="bank-clock" role="timer" aria-label="剩餘時間"></strong>':'')+'</div>'+
   '<h1>第 '+(round.index+1)+' 題，共 '+round.ids.length+' 題</h1><progress class="quiz-progress" max="'+round.ids.length+'" value="'+answered+'" aria-label="已作答題數"></progress></div>'+
   '<section class="card question bank-question"><div class="row spread"><p class="bank-meta">'+metadata(row)+'</p>'+bookmarkButton(id,data.bookmarks.includes(id))+'</div>'+
   questionContent(row,question)+'<form id="bank-answer">'+choicesMarkup(question,selected,revealed)+
   (revealed?feedback(row,question,selected):'')+
   '<div class="row bank-round-actions">'+(isExam
     ? '<button type="button" class="btn" id="bank-prev" '+(round.index===0?'disabled':'')+'>上一題</button>'+
       '<button type="button" class="btn primary" id="bank-next" '+(round.index===round.ids.length-1?'disabled':'')+'>下一題</button>'+
       '<button type="button" class="btn" id="bank-flag" aria-pressed="'+round.flags.includes(id)+'">標記待檢查</button>'
     : revealed
       ? '<button type="button" class="btn primary" id="bank-next">'+(round.index===round.ids.length-1?'查看結果':'下一題')+'</button>'
       : '<button class="btn primary" id="bank-commit" disabled>確認答案</button>'+
         '<button type="button" class="btn" id="bank-defer">'+(data.deferred.includes(id)?'留待稍後，跳到下一題':'稍後再做')+'</button>')+'</div></form></section>'+
   (isExam?'<div class="question bank-exam-nav">'+examNavigator(round)+'<button class="btn primary" id="bank-exam-submit">交卷並評分</button></div>':'');
  if (row.localPaper) LocalPaper.mount($('#local-paper'), row);
  if (!revealed && !isExam && Number.isInteger(selected)) $('#bank-commit').disabled = false;
  bindBookmarks();
  const saveRound = change => {
   const newest = read();
   const active = readRound(newest,isExam);
   if (!active || active.token!==round.token || active.done) {
    renderRound();
    return false;
   }
   change(active,newest);
   active.lastActive = Date.now();
   write(newest);
   Object.assign(round,active);
   return true;
  };
  const move = index => {
   if (saveRound(active=>{active.index=index;})) renderRound(true);
  };
  if (focusPrompt) {$('#bank-prompt').focus({preventScroll:true});window.scrollTo(0,0);}
  else if (routeHadFocus) focusHeading();

  $('#bank-answer').onchange = event => {
   if (event.target.name !== 'answer' || revealed) return;
   if (isExam && round.deadline <= Date.now()) { finishExam(rows,true); return; }
   if (!saveRound(active=>{active.choices[id]=Number(event.target.value);})) return;
   if (!isExam) {
    $('#bank-commit').disabled = false;
    return;
   }
   $('.quiz-progress').value = Object.keys(round.choices).length;
   const sheet = $('.bank-nav-sheet');
   sheet.outerHTML = examNavigator(round);
   bindNavigator();
  };

  function bindNavigator() {
   $$('[data-bank-goto]',main).forEach(b=>b.onclick=()=>move(Number(b.dataset.bankGoto)));
  }

  $('#bank-answer').onsubmit = event => {
   event.preventDefault();
   if (isExam || revealed || Object.hasOwn(round.results,id) || !Number.isInteger(round.choices[id])) return;
   const saved = saveRound((active,newest)=>{
    if (Object.hasOwn(active.results,id)) return;
    active.results[id] = round.choices[id] === question.answer;
    active.choices[id] = round.choices[id];
    recordBank(newest,row,active.choices[id],question.answer,round.mode==='review');
   });
   if (saved) renderRound().then(()=>$('#bank-feedback')?.focus());
  };
  if (isExam) {
   $('#bank-prev').onclick = () => move(round.index-1);
   $('#bank-flag').onclick = event => {
    if (!saveRound(active=>{
     const found = active.flags.indexOf(id);
     if (found>=0) active.flags.splice(found,1);
     else active.flags.push(id);
    })) return;
    event.currentTarget.setAttribute('aria-pressed',String(round.flags.includes(id)));
    $('.bank-nav-sheet').outerHTML = examNavigator(round);
    bindNavigator();
   };
   $('#bank-exam-submit').onclick = () => {
    const blankCount = round.ids.length-Object.keys(round.choices).length;
    if (confirm(blankCount?'尚有 '+blankCount+' 題未作答。確定交卷？':'確定交卷並查看結果？')) {
     clearInterval(roundClock);
     finishExam(rows);
    }
   };
   bindNavigator();
   const tick = () => {
    const seconds = Math.max(0,Math.ceil((round.deadline-Date.now())/1000));
    $('#bank-clock').textContent = String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
    if (!seconds) {
     clearInterval(roundClock);
     finishExam(rows,true);
    }
   };
   roundClock = setInterval(tick,1000);
   tick();
  }
  const later = $('#bank-defer');
  if (later) later.onclick = () => {
   if (!saveRound((active,newest)=>deferPractice(active,newest,id))) return;
   renderRound(true);
  };
  const next = $('#bank-next');
  if (next) next.onclick = () => {
   if (!isExam && round.index===round.ids.length-1) {
    if (saveRound(active=>{active.done=true;})) renderRound();
   } else move(round.index+1);
  };
 }

 function summary(round, rows, close, label) {
  const correct = Object.values(round.results).filter(Boolean).length;
  const unanswered = round.ids.length-Object.keys(round.results).length;
  renderNavigation('bank',round.mode==='exam'?'test':'run');
  const mistakes = round.ids.filter(id=>round.results[id]===false);
  main.innerHTML = header('答對 '+correct+' 題，共 '+round.ids.length+' 題',
   (round.endedBy==='time'?'時間到，已交卷。':'')+label+(unanswered?' · 未作答 '+unanswered+' 題':''))+
   '<div class="row result-actions">'+(mistakes.length?'<button class="btn primary" id="retry-mistakes">複習這次錯題</button>':
    round.mode==='exam'?'':'<button class="btn primary" id="repeat-practice">再練一組</button>')+btn('回首頁','home')+btn('稍後再做','review/later')+'</div>'+
   '<section class="card question"><div class="row spread"><h2>逐題檢討</h2>'+btn('返回'+(close==='exam'?'試卷':close.startsWith('review')?'錯題筆記':'題庫'),close)+'</div>'+
   round.ids.map((id,i)=>{
    const row=rows.get(id), result=round.results[id];
    return '<details class="review-item" data-result-index="'+i+'"><summary>第 '+(i+1)+' 題 · '+escape(row.topic || row.subject)+' · '+
     (result===undefined?'未作答':result?'答對':'待訂正')+'</summary><div class="bank-result-detail"></div></details>';
   }).join('')+'</section>';
  const retry = $('#retry-mistakes'), repeat = $('#repeat-practice');
  if (retry) retry.onclick=()=>startRound(mistakes,'review');
  if (repeat) {
   if (round.origin==='daily') repeat.textContent='返回今日分單元練習';
   repeat.onclick=()=>{if(round.origin==='daily') location.hash='bank/daily';else startQuickPractice('math',round.ids);};
  }
  $$('[data-result-index]',main).forEach(details=>details.ontoggle=async()=>{
   if (!details.open || details.dataset.loaded) return;
   details.dataset.loaded = 'true';
   const row = rows.get(round.ids[Number(details.dataset.resultIndex)]);
   const panel = $('.bank-result-detail',details);
   if (!Object.hasOwn(round.results,row.id) && read().deferred.includes(row.id)) {
    panel.innerHTML = '<p>已保留，尚未作答。</p>'+btn('到稍後再做','review/later'); return;
   }
   panel.textContent = '載入題目…';
   try {
    const question = await row.getQuestion();
    panel.innerHTML = '<p class="bank-meta">'+metadata(row)+'</p>'+questionContent(row,question)+
     '<p>你的作答 '+(letter(round.choices[row.id]) || '未作答')+'</p>'+feedback(row,question,round.choices[row.id]);
    $('#bank-prompt',panel)?.removeAttribute('id');
    $('#bank-feedback',panel)?.removeAttribute('id');
   } catch {
    panel.textContent = '目前無法載入此題。可收起後重新展開再試一次。';
    delete details.dataset.loaded;
   }
  });
  focusHeading();
  window.scrollTo(0,0);
 }


 async function laterRoom() {
  const route=location.hash;
  loading('稍後再做');
  const {rows,incomplete}=await catalog();
  if (location.hash!==route) return;
  const indexed=new Map(rows.map(row=>[row.id,row]));
  const draw = ()=>{
   const ids=read().deferred, found=ids.filter(id=>indexed.has(id));
   main.innerHTML='<div class="student-column">'+backLink('返回複習','review')+
    header('稍後再做','先跳過的題目留在這裡，不算答錯，也不算完成。')+
    reviewLinks('later')+sourceNotice(incomplete)+
    (found.length?'<button type="button" class="btn primary" id="start-later">依序練習 '+found.length+' 題</button>':'<p>還沒有待做題目。</p>')+
    (ids.length>found.length?'<p class="muted">另有 '+(ids.length-found.length)+' 題目前無法載入，標記仍保留。</p>':'')+
    '<ul class="section-links">'+found.map((id,i)=>{
     const row=indexed.get(id);
     return '<li class="card"><p class="bank-meta">'+metadata(row)+'</p><h3>'+escape(row.title||row.topic||'試題')+'</h3>'+
      '<div class="row"><button type="button" class="btn primary" data-later-start="'+i+'">作答</button>'+
      '<button type="button" class="btn" data-later-remove="'+i+'">移除標記</button></div></li>';
    }).join('')+'</ul></div>';
   const all=$('#start-later');
   if(all) all.onclick=()=>startRound(found,'practice',{origin:'review'});
   $$('[data-later-start]',main).forEach(b=>{b.onclick=()=>startRound([found[+b.dataset.laterStart]],'practice',{origin:'review'});});
   $$('[data-later-remove]',main).forEach(b=>{b.onclick=()=>{
    const data=read();data.deferred=data.deferred.filter(id=>id!==found[+b.dataset.laterRemove]);write(data);draw();focusHeading();
   };});
  };
  draw();
 }

 function reviewLinks(active) {
  return '<nav class="review-nav row" aria-label="錯題與收藏"><a class="btn" href="#review/unit"'+(active==='legacy'?' aria-current="page"':'')+'>單元錯題</a>'+
   '<a class="btn" href="#review/bank"'+(active==='bank'?' aria-current="page"':'')+'>題庫錯題</a>'+
   '<a class="btn" href="#review/saved"'+(active==='saved'?' aria-current="page"':'')+'>收藏題目</a>'+ '<a class="btn" href="#review/later"'+(active==='later'?' aria-current="page"':'')+'>稍後再做</a>'+btn('學習紀錄','progress')+'</nav>';
 }

 async function notebook(topic) {
  const route = location.hash;
  const saved = topic === 'saved', data = read();
  loading(saved?'收藏題目':'題庫錯題');
  const {rows,incomplete} = await catalog();
  if (location.hash !== route) return;
  const ids = saved ? new Set(data.bookmarks) : new Set(Object.keys(data.reviews));
  const found = rows.filter(row=>ids.has(row.id));
  const status = r => r.stage===intervals.length?'已熟練':r.due<=day()?'已到期':'待複習';
  const due = saved ? [] : dueRows(found,data.reviews);
  const today = due.slice(0,30);
  const focusWasOnLoading = main.contains(document.activeElement);
  main.innerHTML = backLink('返回複習','review')+header(saved?'收藏題目':'題庫錯題',saved?'從題庫或作答畫面收藏題目。':'錯題依第 1、3、7、14、30 天安排複習，首次答對後進入下一次複習。')+
   reviewLinks(saved?'saved':'bank')+sourceNotice(incomplete)+
   (!saved&&found.length?'<section class="card row spread bank-due"><div><h2>到期複習</h2><p class="muted">'+due.length+' 題已到期</p></div>'+
    (due.length?'<button class="btn primary" id="bank-due">開始複習 '+today.length+' 題</button>':'')+'</section>':'')+
   '<section class="bank-results"><h2 id="notebook-heading" tabindex="-1">'+ (saved?'已收藏':'錯題清單') +'</h2>'+
   (!saved&&found.length?'<label class="select bank-review-filter">複習狀態<select id="bank-review-filter"><option value="">全部</option><option>已到期</option><option>待複習</option><option>已熟練</option></select></label>':'')+
   '<div id="notebook-list"></div><div class="row bank-pager" id="notebook-pager"></div></section>';
  if (today.length) $('#bank-due').onclick=()=>startRound(today.map(row=>row.id),'review');
  let page = 0;
  function draw() {
   const filter = $('#bank-review-filter')?.value;
   const bookmarks = new Set(read().bookmarks);
   const records = saved ? found.filter(row=>bookmarks.has(row.id)) : found.filter(row=>!filter || status(data.reviews[row.id])===filter);
   page = Math.min(page,Math.max(0,Math.ceil(records.length/perPage)-1));
   $('#notebook-list').innerHTML = records.length ? '<ul class="bank-list">'+records.slice(page*perPage,(page+1)*perPage).map(row=>{
    const review = data.reviews[row.id];
    return '<li><div><p class="bank-meta">'+metadata(row)+'</p><h3>'+escape(row.title || row.topic || '試題')+'</h3>'+
     (row.preview?'<p class="bank-preview">'+escape(row.preview)+'</p>':'')+
     (!saved?'<p class="muted micro">'+status(review)+(review.stage<intervals.length?' · 第 '+intervals[review.stage]+' 天 · '+review.due:'')+'</p>':'')+
     '</div><div class="row bank-row-actions">'+bookmarkButton(row.id,read().bookmarks.includes(row.id))+
     '<button class="btn" data-bank-start="'+escape(row.id)+'">練習</button></div></li>';
   }).join('')+'</ul>' : '<p class="bank-empty">'+(saved?'還沒有收藏的題目。':'目前沒有符合條件的錯題。')+'</p>'+
     (saved?btn('前往題庫','bank'):found.length?'':quickPracticeButton('開始練習'));
   bindQuickPractice();
   const count = Math.ceil(records.length/perPage);
   $('#notebook-pager').innerHTML = count>1 ? '<button class="btn" data-bank-page="-1" '+(!page?'disabled':'')+'>上一頁</button><span>第 '+(page+1)+' / '+count+' 頁</span><button class="btn" data-bank-page="1" '+(page+1===count?'disabled':'')+'>下一頁</button>' : '';
   bindBookmarks(selected=>{
    if (saved && !selected) {
     draw();
     $('#notebook-heading').focus();
    }
   });
   $$('[data-bank-start]',main).forEach(b=>b.onclick=()=>startRound([b.dataset.bankStart],'practice',{origin:'review'}));
   $$('[data-bank-page]',main).forEach(b=>b.onclick=()=>{
    page+=Number(b.dataset.bankPage);
    draw();
    $('#notebook-pager button:not(:disabled)')?.focus();
   });
  }
  if ($('#bank-review-filter')) $('#bank-review-filter').onchange=()=>{page=0;draw();};
  draw();
  if (focusWasOnLoading) focusHeading();
  restoreListScroll();
 }

 function examRoom() {
  const existing = readRound(read(),true);
  main.innerHTML = backLink('返回練習','practice')+header('其他試卷與模考','')+
   '<div class="bank-exam-grid"><section class="card"><h2>歷屆會考整卷</h2><p class="muted">依正式題本的題序及考試時間作答。</p><div class="row block">'+btn('選擇會考題本','papers','primary')+'</div></section>'+
   '<section class="card"><h2>學校考古題</h2><p class="muted">依學校原始題本逐題作答或查看公開來源。</p><div class="row block">'+btn('選擇學校試卷','school-exams')+btn('查看題本來源','tcool')+'</div></section>'+
   '<section class="card"><h2>題庫計時模擬</h2><p class="muted">只用歷屆會考原題依指定範圍組卷。時間到自動交卷。</p>'+
   '<form id="bank-exam-form" class="bank-filter-grid block"><label class="select">科目<select name="subject">'+optionList(subjectNames.map(name=>[name,name]),'混合五科')+'</select></label>'+
   '<label class="select">冊別<select name="volume">'+optionList([['1-4','第一至第四冊'],...Array.from({length:6},(_,i)=>[i+1,'第 '+(i+1)+' 冊'])],'全部冊別')+'</select></label>'+
   '<label class="select">題數<select name="count"><option>10</option><option>20</option><option>30</option></select></label>'+
   '<label class="select">分鐘<select name="minutes"><option>15</option><option>30</option><option>45</option><option>60</option></select></label>'+
   '<div class="row bank-exam-start"><button class="btn primary">開始計時</button>'+(existing?.mode==='exam'?btn(existing.done?'上次計時模擬結果':'繼續計時模擬','bank/test'):'')+'</div></form><p id="bank-exam-status" role="status" class="muted micro"></p></section>'+
   '<section class="card"><h2>短版模擬考</h2><p class="muted">12 題、18 分鐘，依序作答。</p><div class="row block">'+btn('開啟短版模擬考','quiz/mock')+'</div></section></div>'+
   '<details class="block resource-disclosure"><summary>外部學習工具</summary>'+sectionLinks([['ATLAS 學習工具','','atlas'],['TCOOL 考古題','','tcool']])+'</details>';
  const form = $('#bank-exam-form');
  form.onsubmit = async event => {
   event.preventDefault();
   const status = $('#bank-exam-status'), submit = $('button',form);
   const settings = new FormData(form);
   const current = readRound(read(),true);
   if (current?.mode==='exam' && !current.done && !confirm('開始新一份試卷會取代上次的作答草稿。確定開始？')) return;
   status.textContent = '正在組卷…';
   submit.disabled = true;
   const {rows} = await catalog();
   if (!form.isConnected) return;
   const subject = settings.get('subject'), volume = settings.get('volume'), count = Number(settings.get('count'));
   const eligible = rows.filter(row=>sourceMatches(row,'official')&&(!subject || row.subject===subject)&&
    volumeMatches(row,volume));
   if (!eligible.length) {
    status.textContent = '這個範圍目前沒有可以作答的題目。';
    submit.disabled = false;
    return;
   }
   if (eligible.length<count && !confirm('此範圍共有 '+eligible.length+' 題。用這些題目開始計時？')) {
    status.textContent = '可調整範圍後重新組卷。';
    submit.disabled = false;
    return;
   }
   startRound(shuffle(eligible).slice(0,count).map(row=>row.id),'exam',{minutes:Number(settings.get('minutes'))});
  };
 }

 function progressRoom() {
  const activity = combinedActivity();
  if (!activity.length) {
   main.innerHTML = '<div class="student-column">'+backLink('返回複習','review')+
    header('學習紀錄','完成練習後，就能在這裡查看結果。')+quickPracticeButton('開始練習')+
    sectionLinks([['ATLAS 練習歷程','','atlas/results'],['備份與設定','','settings']])+'</div>';
   bindQuickPractice();
   return;
  }
  const relevant = activity.filter(item=>subjectNames.includes(item.subject));
  const byTopic = new Map();
  for (const item of relevant) {
   if (!item.topic || /整卷題$/.test(item.topic)) continue;
   const id = item.subject+'|'+item.topic;
   const entry = byTopic.get(id) || {subject:item.subject,topic:item.topic,total:0,correct:0};
   entry.total++;
   entry.correct += Number(item.correct);
   byTopic.set(id,entry);
  }
  const weak = [...byTopic.values()].filter(x=>x.correct<x.total)
   .sort((a,b)=>a.correct/a.total-b.correct/b.total || b.total-a.total).slice(0,8);
  const percent = items => items.length ? Math.round(items.filter(x=>x.correct).length*100/items.length) : 0;
  main.innerHTML = backLink('返回複習','review')+header('學習紀錄','學習紀錄儲存在此瀏覽器。')+
   '<div class="bank-summary"><div><span>作答次數</span><strong>'+activity.length+'</strong></div><div><span>答對率</span><strong>'+(activity.length?percent(activity)+'%':'—')+
   '</strong></div><div><span>今日到期</span><strong>'+(dueCount()+Object.values(state.reviews).filter(r=>r.stage<intervals.length&&r.due<=day()).length)+'</strong></div></div>'+
   '<div class="grid block"><section class="card"><h2>各科答對率</h2>'+subjectNames.map(subject=>{
    const items = relevant.filter(a=>a.subject===subject);
    return progress(subject,{n:items.length,p:percent(items)});
   }).join('')+'</section><section class="card"><h2>待加強主題</h2>'+
   (weak.length?'<ul class="bank-weak">'+weak.map(row=>'<li><div><b>'+escape(row.topic)+'</b><p class="muted micro">'+escape(row.subject)+'</p></div><span>'+row.correct+' / '+row.total+' 答對</span></li>').join('')+'</ul>':'<p class="muted">開始作答後可在此查看待加強的主題。</p>')+
   '</section></div><div class="row block">'+btn('錯題筆記','review')+btn('ATLAS 練習歷程','atlas/results')+btn('備份與外觀設定','settings')+'</div>';
 }

 return {read,write,validate,escape,sourceMatches,officialPassRate,dailyUnit,dailyQuestionOrder,deferPractice,laterRoom,bookmarkButton,bindBookmarks,bankRoom,notebook,examRoom,progressRoom,reviewLinks,dueCount,startDueReview,stopClock,draft,hasDraft,resumeDrafts,quickCount,startQuickPractice,hasAttempts:()=>Boolean(read().attempts.length)};
})();
