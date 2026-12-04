(()=>{
'use strict';
const cardKey='cap-atlas-cards-v1',logKey='cap-tcool-exams-v1';
const subjects=['國文','英文','數學','自然','社會','寫作'];
const intervalsDays=[1,3,7,14,30];
const sources=[
 {type:'會考',name:'國中教育會考｜歷屆試題',detail:'各年度官方試題、參考答案及試題分析',url:'https://cap.rcpet.edu.tw/examination.html'},
 {type:'會考',name:'115 年會考',detail:'各科題本、參考答案、試題說明及統計',url:'https://cap.rcpet.edu.tw/exam/115/115exam.html'},
 {type:'段考',name:'桃園市立桃園國中',detail:'TCOOL 收錄的校方考古題資料夾',url:'https://drive.google.com/drive/folders/1tDXaKyEiP0qTIxWPaROcoR_QjfdCLjO-'},
 {type:'段考',name:'桃園市立大有國中',detail:'校方段考資料庫，含 114 學年度目錄',url:'https://www.dyjhs.tyc.edu.tw/modules/tad_uploader/index.php?of_cat_sn=3'},
 {type:'段考',name:'桃園市立自強國中',detail:'TCOOL 收錄的校方段考題庫資料夾',url:'https://drive.google.com/drive/folders/1BQFNJxFEFHDd76cIHCe0FjmXRJ2Cg7oD'},
 {type:'總目錄',name:'TCOOL 中小學題庫網',detail:'查找其他學校、科目與歷屆考試',url:'https://www.tcool.cc/'}
];
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v));
const validInt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const text=(v,max)=>typeof v==='string'&&v.length>0&&v.length<=max;
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const validCard=c=>c&&text(c.id,100)&&text(c.front,500)&&text(c.back,2000)&&validDate(c.due)&&validInt(c.stage,0,5);
const validLog=c=>c&&text(c.id,100)&&text(c.title,200)&&subjects.includes(c.subject)&&validDate(c.date)&&validInt(c.total,1,1000)&&validInt(c.correct,0,c.total)&&typeof c.note==='string'&&c.note.length<=2000;
function load(key,validate){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v.filter(validate):[]}catch{return []}}
function store(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{note('無法儲存，請檢查瀏覽器空間。');return false}}
const cards=()=>load(cardKey,validCard),logs=()=>load(logKey,validLog);
const todayCards=()=>cards().filter(c=>c.due<=day()).sort((a,b)=>a.due.localeCompare(b.due));
const ratio=(right,total)=>total?Math.round(100*right/total):0;
const sum=(list,key)=>list.reduce((n,x)=>n+x[key],0);
const pct=list=>ratio(sum(list,'correct'),sum(list,'total'));
const ext=(label,url)=>'<a class="btn" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(label)+' <span aria-hidden="true">↗</span></a>';
const options=subjects.map(s=>'<option>'+s+'</option>').join('');
nav.tcool='TCOOL 考古題';symbols.tcool=symbols.papers;
nav.atlas='ATLAS 學習中心';symbols.atlas=symbols.book;
const previous=render;
render=function(){
 previous();
 const page=currentRoute().page;
 if(page==='tcool')paperDirectory();
 if(page==='atlas')atlas();
 if(page==='home'){
  main.insertAdjacentHTML('afterbegin','<section class="atlas-home-strip"><div><span class="atlas-eyebrow">CAP × ATLAS</span><h2>從真題開始，讓每次練習都有紀錄。</h2><p>官方會考、TCOOL 段考與個人複習工具</p></div><div class="row">'+btn('考古題資源','tcool','primary')+btn('個人學習中心','atlas')+'</div></section>');
 }
};
function paperDirectory(){
 main.innerHTML=header('TCOOL 考古題','以 TCOOL 收錄的官方原始來源為入口，選擇題本並核對答案。')+
 '<div class="atlas-banner"><div><span class="atlas-eyebrow">真題練習</span><h2>先選題本，完成後記錄結果</h2><p>會考歷屆、桃園國中段考及其他學校考古題</p></div>'+btn('記錄作答結果','atlas/results','primary')+'</div>'+
 '<section class="card atlas-directory"><div class="row spread"><h2>題本來源</h2>'+ext('TCOOL 原站','https://www.tcool.cc/')+'</div><div class="atlas-filter"><label>搜尋來源<input id="atlas-search" placeholder="例如：桃園、115、會考" type="search"></label><label>類別<select id="atlas-type"><option value="">全部類別</option><option>會考</option><option>段考</option><option>總目錄</option></select></label></div><div id="atlas-sources" aria-live="polite"></div></section>'+
 '<p class="muted micro block">來源：<a href="https://www.tcool.cc/" target="_blank" rel="noopener noreferrer">TCOOL</a>。試題與解答以官方發布為準；連結開啟原始來源，不自動大量下載或轉載。個別校方資料夾可能需要權限。</p>';
 const search=$('#atlas-search'),type=$('#atlas-type'),list=$('#atlas-sources');
 function filter(){const q=search.value.trim().toLowerCase();const rows=sources.filter(s=>(!type.value||s.type===type.value)&&(!q||(s.name+' '+s.detail+' '+s.type).toLowerCase().includes(q)));list.innerHTML=rows.length?rows.map(s=>'<article class="atlas-source"><div><span class="pill">'+e(s.type)+'</span><h3>'+e(s.name)+'</h3><p class="muted">'+e(s.detail)+'</p></div>'+ext('開啟題庫',s.url)+'</article>').join(''):'<p class="muted block">沒有符合條件的來源，請修改搜尋條件。</p>';}
 search.oninput=filter;type.onchange=filter;filter();
}
function atlas(){
 const all=logs(),queue=todayCards(),c=cards(),tab=currentRoute().topic||'overview';
 main.innerHTML=header('ATLAS 學習中心','學習總覽、考古題紀錄與主動回想。所有個人紀錄保存在目前裝置。')+
 '<div class="atlas-tabs" role="navigation" aria-label="ATLAS 功能">'+[['overview','學習總覽'],['results','真題紀錄'],['cards','回憶卡'],['backup','備份']].map(([id,label])=>'<a class="chip '+(tab===id?'selected':'')+'" '+(tab===id?'aria-current="page"':'')+' href="#atlas/'+id+'">'+label+'</a>').join('')+'</div><div id="atlas-panel"></div>';
 const panel=$('#atlas-panel');
 if(tab==='results')resultPanel(panel,all);
 else if(tab==='cards')cardPanel(panel,c,queue);
 else if(tab==='backup')backupPanel(panel);
 else{
 panel.innerHTML='<div class="atlas-metrics"><article class="card"><span>練習紀錄</span><strong>'+all.length+'</strong><small>手動登錄試卷</small></article><article class="card"><span>累積答對率</span><strong>'+(all.length?pct(all)+'%':'—')+'</strong><small>依實際答對／總題數加權</small></article><article class="card"><span>待複習回憶卡</span><strong>'+queue.length+'</strong><small>共 '+c.length+' 張</small></article></div>'+
 '<div class="atlas-grid"><article class="card"><h2>各科真題表現</h2><p class="muted micro">根據手動登錄的真題結果，不推估會考等級。</p>'+subjects.map(s=>{const v=all.filter(x=>x.subject===s);return progress(s,{n:sum(v,'total'),p:pct(v)});}).join('')+'</article><article class="card"><h2>下一步</h2><p>選擇真題、完成作答，再整理錯因與知識弱點。</p><div class="atlas-actions">'+btn('找考古題','tcool','primary')+btn('登錄真題結果','atlas/results')+btn('複習回憶卡','atlas/cards')+btn('原有 CAP 主題講義','study')+btn('原有 CAP 錯題紀錄','review')+'</div></article></div>';
 }
}
function resultPanel(panel,all){
 panel.innerHTML='<div class="atlas-grid"><section class="card"><h2>新增真題紀錄</h2><form id="atlas-result-form" class="atlas-form"><label>試卷名稱<input name="title" maxlength="200" required placeholder="例如 115 年會考數學"></label><div class="atlas-form-row"><label>科目<select name="subject">'+options+'</select></label><label>作答日期<input type="date" name="date" required value="'+day()+'"></label></div><div class="atlas-form-row"><label>總題數<input type="number" name="total" min="1" max="1000" required></label><label>答對題數<input type="number" name="correct" min="0" max="1000" required></label></div><label>錯題題號、錯因與待加強觀念<textarea name="note" maxlength="2000" rows="4" placeholder="例如：第 8 題，圓周角判讀錯誤"></textarea></label><button class="btn primary">儲存紀錄</button><p id="atlas-result-error" class="muted" role="status"></p></form></section><section class="card"><h2>練習歷程</h2><div id="atlas-records">'+(all.length?all.slice().reverse().map(x=>'<article class="atlas-record"><div class="row spread"><h3>'+e(x.title)+'</h3><span class="pill">'+ratio(x.correct,x.total)+'%</span></div><p class="muted micro">'+e(x.subject)+' · '+e(x.date)+' · '+x.correct+'/'+x.total+'</p>'+(x.note?'<p class="atlas-notes">'+e(x.note)+'</p>':'')+'<button class="btn" data-atlas-remove="'+e(x.id)+'">刪除紀錄</button></article>').join(''):'<p class="muted block">尚未登錄真題。從 TCOOL 選擇試卷開始。</p>')+'</div></section></div>';
 $('#atlas-result-form').onsubmit=ev=>{ev.preventDefault();const f=new FormData(ev.target),item={id:uid(),title:String(f.get('title')).trim(),subject:String(f.get('subject')),date:String(f.get('date')),total:Number(f.get('total')),correct:Number(f.get('correct')),note:String(f.get('note')).trim()};if(!validLog(item)){$('#atlas-result-error').textContent='請確認日期、名稱及答對題數不大於總題數。';return}if(store(logKey,[...logs(),item]))atlas();};
 $$('[data-atlas-remove]').forEach(b=>b.onclick=()=>{if(confirm('刪除此筆真題紀錄？')&&store(logKey,logs().filter(x=>x.id!==b.dataset.atlasRemove)))atlas();});
}
function cardPanel(panel,all,queue){
 const current=queue[0];
 panel.innerHTML='<div class="atlas-grid"><section class="card"><h2>新增回憶卡</h2><form id="atlas-add" class="atlas-form"><label>問題<input name="front" required maxlength="500" placeholder="例如：圓周角定理是什麼？"></label><label>答案<textarea name="back" required maxlength="2000" rows="4"></textarea></label><button class="btn primary">新增回憶卡</button></form></section><section class="card"><h2>今日回想</h2><p class="muted micro">'+queue.length+' 張到期 · 共 '+all.length+' 張</p>'+(current?'<div class="atlas-flash"><h3>'+e(current.front)+'</h3><details id="atlas-answer"><summary>顯示答案</summary><p class="atlas-notes">'+e(current.back)+'</p></details><div class="row"><button class="btn" id="atlas-again" disabled>再練習</button><button class="btn primary" id="atlas-known" disabled>已掌握</button></div></div>':'<p class="block">目前沒有到期的回憶卡。</p>')+'</section></div><section class="card block"><h2>全部回憶卡</h2>'+(all.length?all.map(x=>'<article class="atlas-record"><h3>'+e(x.front)+'</h3><p class="muted micro">下次複習：'+e(x.due)+'</p><button class="btn" data-atlas-card-remove="'+e(x.id)+'">刪除回憶卡</button></article>').join(''):'<p class="muted">尚無回憶卡。</p>')+'</section>';
 $('#atlas-add').onsubmit=ev=>{ev.preventDefault();const f=new FormData(ev.target),item={id:uid(),front:String(f.get('front')).trim(),back:String(f.get('back')).trim(),due:day(),stage:0};if(validCard(item)&&store(cardKey,[...cards(),item]))atlas();};
 if(current){const answer=$('#atlas-answer');answer.ontoggle=()=>{for(const id of ['#atlas-again','#atlas-known'])$(id).disabled=!answer.open;};for(const [id,known] of [['#atlas-again',false],['#atlas-known',true]])$(id).onclick=()=>{if(!answer.open)return;const list=cards(),item=list.find(x=>x.id===current.id);if(!item)return;item.stage=known?Math.min(item.stage+1,5):0;item.due=plus(day(),known?intervalsDays[item.stage-1]:1);if(store(cardKey,list))atlas();};}
 $$('[data-atlas-card-remove]').forEach(b=>b.onclick=()=>{if(confirm('刪除此張回憶卡？')&&store(cardKey,cards().filter(x=>x.id!==b.dataset.atlasCardRemove)))atlas();});
}
function backupPanel(panel){
 panel.innerHTML='<section class="card"><h2>匯出／匯入 ATLAS 紀錄</h2><p>包含新增的真題紀錄與回憶卡。原有 CAP 紀錄仍在「紀錄與設定」獨立備份。</p><div class="atlas-form"><button class="btn primary" id="atlas-export">匯出 JSON</button><label>選擇 ATLAS 備份檔<input type="file" id="atlas-import" accept=".json,application/json"></label><button class="btn" id="atlas-restore">匯入備份</button><p role="status" id="atlas-feedback"></p></div>'+btn('原有 CAP 紀錄與設定','settings')+'</section>';
 $('#atlas-export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({version:1,cards:cards(),logs:logs()},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='CAP-ATLAS-'+day()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);};
 $('#atlas-restore').onclick=async()=>{const file=$('#atlas-import').files[0],feedback=$('#atlas-feedback');if(!file){feedback.textContent='請選擇備份檔。';return}try{if(file.size>10000000)throw Error('備份檔過大。');const data=JSON.parse(await file.text());if(data.version!==1||!Array.isArray(data.cards)||!Array.isArray(data.logs)||!data.cards.every(validCard)||!data.logs.every(validLog))throw Error('備份格式錯誤。');if(!feedback.isConnected)return;if(!confirm('匯入會取代 ATLAS 回憶卡及真題紀錄，確定？'))return;if(store(cardKey,data.cards)&&store(logKey,data.logs))feedback.textContent='已匯入備份。';}catch(err){feedback.textContent=err.message||'無法讀取備份。';}};
}
})();
