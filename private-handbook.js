/* The public repository contains only links, never private question content. */
globalThis.PrivateHandbook=(()=>{
 'use strict';
 const root='https://cap-topic-handbook-private.workspace-991154.chatgpt.site/';
 const subjects={chinese:'Chinese',english:'EnglishReading',math:'Math',nature:'Nature',society:'Society',social:'Society'};
 const years=/^(?:10[2-9]|11[0-5])$/;
 function key(row){
  if(row?.examType!=='official'||row?.verification&&row.verification!=='verified'||typeof row.id!=='string')return null;
  if(/補考|重考|特殊|大陸/.test(String(row.title||'')))return null;
  const m=/^(?:import:)?cap-?(10[2-9]|11[0-5])-(chinese|english|math|nature|society|social)(?:-|:)([1-9]\d?)$/.exec(row.id);
  if(!m||String(row.year)!==m[1]||!row.number||Number(row.number)!==Number(m[3]))return null;
  return 'CAP/'+m[1]+'/P/'+subjects[m[2]]+'/'+m[3]+'/0';
 }
 function link(id){
  if(!/^CAP\/(?:10[2-9]|11[0-5])\/[PS]\/(?:Chinese|EnglishReading|Math|Nature|Society|Writing)\/(?:[1-9]\d?|W1)\/0$/.test(id))return '';
  return '<a class="btn" href="'+root+'question.html?id='+encodeURIComponent(id)+'" target="_blank" rel="noopener noreferrer">同題講解（私用總講義）</a>';
 }
 const entry='<p><a class="btn" href="'+root+'" target="_blank" rel="noopener noreferrer">六科私用總講義</a></p>';
 return {key,link,entry,writing:year=>years.test(year)?link('CAP/'+year+'/P/Writing/W1/0'):''};
})();
