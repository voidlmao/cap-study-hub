(()=>{
const key='cap-atlas-cards-v1';
const read=()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}};
const write=v=>localStorage.setItem(key,JSON.stringify(v));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
nav.atlas='ATLAS 學習中心';symbols.atlas=symbols.book;
const original=render;
render=function(){original();if(currentRoute().page==='atlas')atlas();};
function atlas(){
const cards=read();const due=cards.filter(c=>c.due<=day());
main.innerHTML=header('ATLAS 學習中心','整合學習入口 · 主動回想與考古題')+
'<section class="atlas-grid"><article class="card"><h2>繼續學習</h2><p>依目前的學習紀錄安排複習。</p>'+btn('推薦單元',topicLink(recommended()),'primary')+' '+btn('錯題複習','review')+'</article><article class="card"><h2>考古題資源</h2><p>原有 114、115 年整卷及 TCOOL 題庫入口。</p>'+btn('歷屆整卷','papers')+' <a class="btn" href="https://www.tcool.cc/" target="_blank" rel="noopener noreferrer">TCOOL 題庫</a></article><article class="card"><h2>回憶卡</h2><p>今日待複習：'+due.length+' 張 · 共 '+cards.length+' 張</p><form id="atlas-add"><label>問題<input name="front" required maxlength="500"></label><label>答案<textarea name="back" required maxlength="2000"></textarea></label><button class="btn primary">新增回憶卡</button></form></article><article class="card"><h2>今日回想</h2><div id="atlas-due">'+(due.length?'<strong>'+esc(due[0].front)+'</strong><details><summary>顯示答案</summary><p>'+esc(due[0].back)+'</p></details><button class="btn" id="atlas-again">再練習</button> <button class="btn primary" id="atlas-known">已掌握</button>':'<p>目前沒有到期的回憶卡。</p>')+'</div></article></section><p class="muted">回憶卡僅儲存在此瀏覽器。ATLAS 雲端同步及 AI 教師尚未接線。</p>';
document.querySelector('#atlas-add').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const a=read();a.push({id:crypto.randomUUID(),front:String(f.get('front')),back:String(f.get('back')),due:day(),stage:0});write(a);atlas();};
for(const [id,known] of [['atlas-again',false],['atlas-known',true]]){const b=document.getElementById(id);if(b)b.onclick=()=>{const a=read();const c=a.find(c=>c.id===due[0].id);if(!c)return;c.stage=known?Math.min((c.stage||0)+1,5):0;c.due=plus(day(),known?[1,3,7,14,30][c.stage-1]:1);write(a);atlas();};}
}
})();