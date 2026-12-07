const SchoolExams = (()=>{
'use strict';
const key='cap-school-exams-v1', logKey='cap-tcool-exams-v1';
const letters=['A','B','C','D'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const papers=schoolExamPapers.filter(p=>p.questions.length>0&&p.questions.every((q,i)=>q.number===i+1&&letters.includes(q.answer)&&q.parts.length));
function read(){try{const o=JSON.parse(localStorage.getItem(key)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch{return {}}}
function write(v){try{localStorage.setItem(key,JSON.stringify(v));return true}catch{note('無法儲存測驗紀錄。');return false}}
function draft(p){const r=read()[p.id];return {answers:p.questions.map((q,i)=>letters.includes(r?.answers?.[i])?r.answers[i]:null),index:Number.isInteger(r?.index)?Math.max(0,Math.min(p.questions.length-1,r.index)):0,submitted:r?.submitted===true,attemptId:typeof r?.attemptId==='string'?r.attemptId:null};}
function save(p,r){const o=read();r.lastActive=Date.now();o[p.id]=r;return write(o)}
function resumeDraft(){
 const records=read();
 return papers.flatMap(p=>{
  const stored=records[p.id];
  if(!stored||stored.submitted)return [];
  const r=draft(p);
  if(!r.answers.some(Boolean)&&!r.index&&!stored.lastActive)return [];
  return [{route:'school-exams/'+p.id,label:'繼續作答',title:p.title,
   position:'第 '+(r.index+1)+' 題，共 '+p.questions.length+' 題',at:Number(stored.lastActive)||0}];
 }).sort((a,b)=>b.at-a.at)[0];
}
function stats(p,r){return {answered:r.answers.filter(Boolean).length,correct:p.questions.filter((q,i)=>q.answer===r.answers[i]).length};}
const ext=(label,url)=>'<a class="btn" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>';
nav['school-exams']='全臺真題測驗';symbols['school-exams']=symbols.quiz;
const prior=render;
render=function(){
 prior();
 const r=currentRoute();
 if(r.page==='school-exams'){const p=papers.find(x=>x.id===r.topic);if(p){if(lastPaper!==p.id){wrongOnly=false;lastPaper=p.id;}test(p);}else catalog();}
};
const archives=[
 ['臺北市','臺北市立誠正國中','https://www.ccjh.tp.edu.tw/nss/p/546421'],
 ['新北市','新北市立中正國中','https://www.ccjhs.ntpc.edu.tw/p/406-1000-12731%2Cr114.php?Lang=zh-tw'],
 ['新北市','新北市立新莊國中','https://www.hcjh.ntpc.edu.tw/p/406-1000-10866%2Cr173.php?Lang=zh-tw'],
 ['新北市','新北市立三和國中','https://www.shjh.ntpc.edu.tw/p/406-1000-10599%2Cr76.php?Lang=zh-tw'],
 ['桃園市','桃園市立大有國中','https://www.dyjhs.tyc.edu.tw/modules/tad_uploader/index.php?of_cat_sn=3'],
 ['嘉義縣','嘉義縣立太保國中','https://www.tpjh.cyc.edu.tw/modules/tad_uploader/index.php?of_cat_sn=36'],
 ['高雄市','高雄市立鼓山高中國中部','https://www.kusjh.kh.edu.tw/sidelist/68']
];
function catalog(){
 const total=papers.reduce((n,p)=>n+p.questions.length,0);
 main.innerHTML=header('全臺真題測驗','各校段考逐題練習 · 依官方題本與解答匯入')+
 '<div class="atlas-metrics"><article class="card"><span>已匯入試卷</span><strong>'+papers.length+'</strong><small>含完整選擇題</small></article><article class="card"><span>已匯入題數</span><strong>'+total+'</strong><small>原題圖文與正式答案</small></article><article class="card"><span>已匯入學校</span><strong>'+new Set(papers.map(p=>p.school)).size+'</strong><small>不限桃園市</small></article></div>'+
 '<section class="card block school-list"><h2>可在線作答的試卷</h2><div class="atlas-filter"><label>搜尋學校、試卷或科目<input id="school-search" type="search" placeholder="例如：中正、自然、九年級"></label><label>縣市<select id="school-city"><option value="">全部縣市</option>'+[...new Set(papers.map(p=>p.city))].map(c=>'<option>'+esc(c)+'</option>').join('')+'</select></label></div><div id="school-list"></div></section>'+
 '<section class="card block"><h2>全臺來源待匯入清單</h2><p class="muted micro">以下來源可供後續查找；尚未轉成逐題資料的試卷不列為已匯入。</p>'+archives.map(([city,name,url])=>'<article class="atlas-source"><div><span class="pill">'+esc(city)+'</span><h3>'+esc(name)+'</h3></div>'+ext('校方題庫',url)+'</article>').join('')+'<div class="row block">'+ext('TCOOL 全臺題庫','https://www.tcool.cc/')+ext('國中會考官方歷屆試題','https://cap.rcpet.edu.tw/examination.html')+'</div></section>';
 const search=$('#school-search'),city=$('#school-city');
 function draw(){const q=search.value.trim().toLowerCase();const list=papers.filter(p=>(!city.value||city.value===p.city)&&(!q||(p.school+' '+p.title+' '+p.subject+' '+p.city).toLowerCase().includes(q)));$('#school-list').innerHTML=list.length?list.map(p=>{const r=draft(p),s=stats(p,r);return '<article class="atlas-source"><div><span class="pill">'+esc(p.city)+' · '+esc(p.subject)+'</span><h3>'+esc(p.school)+'｜'+esc(p.title)+'</h3><p class="muted">'+p.questions.length+' 題 · '+(r.submitted?'已完成 '+s.correct+'/'+p.questions.length:s.answered?'已作答 '+s.answered+' 題':'尚未開始')+'</p></div>'+btn(r.submitted?'查看結果':s.answered?'繼續作答':'開始測驗','school-exams/'+p.id,'primary')+'</article>'}).join(''):'<p class="muted block">沒有符合條件的已匯入試卷。</p>';}
 search.oninput=draw;city.onchange=draw;draw();
}
function crop(p,q,parts=q.parts,kind='原始試題'){
 return parts.map((a,i)=>'<figure class="school-question-image"><div class="school-crop" style="aspect-ratio:'+a.ratio+'"><img loading="lazy" src="school-exams/'+esc(p.pages[a.page-1])+'" alt="'+kind+'第 '+q.number+' 題'+(parts.length>1?'（第 '+(i+1)+' 部分）':'')+'" style="width:'+(10000/a.w)+'%;left:'+(-100*a.x/a.w)+'%;top:'+(-100*a.y/a.h)+'%" draggable="false"></div></figure>').join('');
}
let wrongOnly=false,lastPaper=null;
function recordResult(p,r){
 const s=stats(p,r);
 try{const raw=JSON.parse(localStorage.getItem(logKey)||'[]'),list=Array.isArray(raw)?raw:[];if(list.some(x=>x.id===r.attemptId))return;
 const incorrect=p.questions.filter((q,i)=>q.answer!==r.answers[i]).map(q=>q.number);
 list.push({id:r.attemptId,title:p.school+' '+p.title,subject:p.subject,date:day(),total:p.questions.length,correct:s.correct,note:incorrect.length?'待訂正題號：'+incorrect.join('、'):''});localStorage.setItem(logKey,JSON.stringify(list));
 }catch{note('測驗已保存，但無法同步到本機 ATLAS 紀錄。');}
}
function test(p){
 let r=draft(p),s=stats(p,r);
 if(wrongOnly&&r.submitted&&r.answers[r.index]===p.questions[r.index].answer){const bad=p.questions.findIndex((q,i)=>q.answer!==r.answers[i]);if(bad>=0)r.index=bad;else wrongOnly=false;}
 const q=p.questions[r.index],selected=r.answers[r.index],n=p.questions.length;
 main.innerHTML='<div class="row spread">'+btn('← 全臺真題測驗','school-exams')+'<span class="muted micro">'+esc(p.school)+' · '+esc(p.subject)+'</span></div>'+
 header(p.title,'原題逐題練習｜'+n+' 題')+
 (r.submitted?'<section class="school-entry"><div><span class="atlas-eyebrow">測驗結果</span><h2>'+Math.round(100*s.correct/n)+'% · '+s.correct+' / '+n+' 答對</h2><p>已作答 '+s.answered+' 題；未作答視為錯誤。</p></div><div class="row"><button class="btn" id="school-wrong" aria-pressed="'+wrongOnly+'">'+(wrongOnly?'顯示全部':'只看錯題')+'</button><button class="btn" id="school-restart">重新測驗</button></div></section>':'<div class="card school-progress"><div class="row spread"><strong>作答進度 '+s.answered+' / '+n+'</strong><span>第 '+q.number+' 題</span></div><progress max="'+n+'" value="'+s.answered+'"></progress></div>')+
 '<div class="school-test-layout"><section class="card school-test-card"><div class="row spread"><h2>第 '+q.number+' 題</h2><span class="pill">'+(r.submitted?(selected===q.answer?'正確':'待訂正'):'單選題')+'</span></div>'+(q.context?.length?'<div class="school-context"><span class="pill">共用圖表／閱讀材料</span>'+crop(p,q,q.context,'共用資料')+'</div>':'')+crop(p,q)+
 '<details class="block"><summary>顯示原始題本此頁</summary><img class="school-full-page" loading="lazy" src="school-exams/'+esc(p.pages[q.parts[0].page-1])+'" alt="原始題本第 '+q.parts[0].page+' 頁">'+(q.parts.length>1&&q.parts[1].page!==q.parts[0].page?'<img class="school-full-page" loading="lazy" src="school-exams/'+esc(p.pages[q.parts[1].page-1])+'" alt="原始題本續頁">':'')+'</details>'+
 '<div class="school-choices" role="group" aria-label="選擇答案">'+letters.map(l=>'<button class="btn school-choice '+(r.submitted&&l===q.answer?'school-correct':r.submitted&&l===selected&&l!==q.answer?'school-incorrect':'')+'" data-school-choice="'+l+'" aria-pressed="'+(selected===l)+'" '+(r.submitted?'disabled':'')+'>'+l+'</button>').join('')+'</div>'+
 (r.submitted?'<p class="school-answer">你的答案：'+(selected||'未作答')+' · 校方答案：'+q.answer+'</p>':'')+
 '<div class="row spread block"><button class="btn" id="school-prev">上一題</button><button class="btn primary" id="school-next">下一題</button></div></section>'+
 '<aside class="card"><h2>題號導覽</h2><div class="school-numbers">'+p.questions.map((item,i)=>wrongOnly&&r.submitted&&item.answer===r.answers[i]?'':'<button data-school-index="'+i+'" class="btn school-number '+(r.index===i?'selected':'')+' '+(r.submitted?(r.answers[i]===item.answer?'school-correct':'school-incorrect'):(r.answers[i]?'school-answered':''))+'" aria-label="第 '+(i+1)+' 題">'+(i+1)+'</button>').join('')+'</div>'+(r.submitted?'':'<button class="btn primary block" id="school-submit">交卷並評分</button>')+
 '<div class="block"><p class="muted micro">來源：校方公開試題及官方解答。原題圖表依頁面區塊呈現；若發現截圖不完整，可對照原始題本。未提供自行編造的解析。</p><div class="atlas-actions">'+ext('學校公告',p.source)+ext('原始試卷',p.paperUrl)+(r.submitted?ext('校方解答',p.answerUrl):'')+'</div></div></aside></div>';
 function move(i){if(i<0||i>=n)return;r.index=i;save(p,r);test(p);}
 const active=p.questions.map((_,i)=>i).filter(i=>!wrongOnly||!r.submitted||r.answers[i]!==p.questions[i].answer);let pos=active.indexOf(r.index);
 $('#school-prev').disabled=pos<=0;$('#school-next').disabled=pos===active.length-1;
 $('#school-prev').onclick=()=>move(active[pos-1]);$('#school-next').onclick=()=>move(active[pos+1]);
 $$('[data-school-index]').forEach(b=>b.onclick=()=>move(Number(b.dataset.schoolIndex)));
 $$('[data-school-choice]').forEach(b=>b.onclick=()=>{if(r.submitted)return;r.answers[r.index]=b.dataset.schoolChoice;if(save(p,r)){test(p);$('[data-school-choice="'+b.dataset.schoolChoice+'"]')?.focus({preventScroll:true});}});
 if(r.submitted){
 $('#school-wrong').onclick=()=>{wrongOnly=!wrongOnly;test(p);};
 $('#school-restart').onclick=()=>{if(!confirm('重新開始此試卷？舊的成績仍保留在 ATLAS 練習歷程。'))return;wrongOnly=false;save(p,{answers:Array(n).fill(null),index:0,submitted:false,attemptId:null});renderNavigation('school-exams',p.id);test(p);focusHeading();};
 }else $('#school-submit').onclick=()=>{if(!confirm('確定交卷？'+(s.answered<n?'尚有 '+(n-s.answered)+' 題未作答。':'')))return;r.submitted=true;r.attemptId='school-'+p.id+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36));if(save(p,r)){recordResult(p,r);renderNavigation('school-exams',p.id);test(p);focusHeading();}};
}
const material = (paper,question) => (question.context?.length
 ? '<div class="school-context">'+crop(paper,question,question.context,'共用資料')+'</div>' : '')+crop(paper,question);
return {material,resumeDraft,isSubmitted:id=>read()[id]?.submitted===true};
})();
const schoolQuestionMaterial = SchoolExams.material;
