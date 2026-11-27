const number=(n,d=2)=>Number(n.toFixed(d));
const mathInfo={
 arc:{start:[116,105],sliders:[['小弧 AB 度數',30,168,1,'°'],['C 點位置',30,150,1,'°']],steps:['辨認已知','連接圓心','找所對弧','計算圓周角與弧長']},
 chord:{start:[3,2],sliders:[['弦心距 OM',1,8,.1,''],['C 到弦中點的距離',0,5,.1,'']],steps:['辨認弦與圓心','作圓心到弦的垂線','找出直角三角形','用畢氏定理']},
 similarity:{start:[40,80],sliders:[['AD 占 AB 的百分比',15,85,1,'%'],['A 點水平位置',44,125,1,'']],steps:['看外部三角形','在兩邊標出分點','連接平行截線','建立對應比例']}
};
const svg=(body,label,css='')=>'<svg class="figure '+css+'" viewBox="0 0 420 290" role="img" aria-label="'+label+'">'+body+'</svg>';
const line=(a,b,stroke='var(--accent)',extra='')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+stroke+'" stroke-width="2.4" '+extra+'/>';
const dot=(pt,label,index=-1,dx=10,dy=-10)=>'<g '+(index>=0?'class="drag" data-drag="'+index+'"':'')+'><circle cx="'+pt[0]+'" cy="'+pt[1]+'" r="'+(index>=0?14:7)+'" fill="transparent"/><circle cx="'+pt[0]+'" cy="'+pt[1]+'" r="4.5" fill="var(--accent)"/><text x="'+(pt[0]+dx)+'" y="'+(pt[1]+dy)+'" fill="currentColor" font-size="16" font-weight="700">'+label+'</text></g>';
const polar=(cx,cy,r,deg)=>[cx+r*Math.cos(deg*Math.PI/180),cy+r*Math.sin(deg*Math.PI/180)];
const bounds=(v,a,b)=>Math.min(b,Math.max(a,v));
function rangeHtml(label,min,max,step,unit,val,i){
 return '<div class="slider"><label for="range-'+i+'">'+label+' <output id="out-'+i+'" for="range-'+i+'">'+number(val)+unit+'</output></label><input type="range" id="range-'+i+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'" data-range="'+i+'"></div>';
}
function geometry(k,s,v){
 const c=[210,144],R=102;
 const circle='<circle cx="210" cy="144" r="102" fill="none" stroke="var(--muted)" stroke-width="2"/>';
 if(k==='arc'){
  const half=v[0]/2,A=polar(...c,R,-90-half),B=polar(...c,R,-90+half),C=polar(...c,R,v[1]);
  const arc='<path d="M '+A.join(' ')+' A 102 102 0 0 1 '+B.join(' ')+'" fill="none" stroke="var(--green)" stroke-width="5"/>';
  const body=circle+line(C,A)+line(C,B)+(s>=1?line(c,A,'var(--muted)')+line(c,B,'var(--muted)')+dot(c,'O'):'')+(s>=2?arc:'')+dot(A,'A',-1,-20,-6)+dot(B,'B',0)+dot(C,'C',1,12,1);
  return [body,[
   'C 是圓周角的頂點，A、B 是角的兩邊與圓的交點。已知小弧 AB 為 '+v[0]+'°，半徑為 10。',
   '連接 OA 與 OB。這兩條半徑形成圓心角 ∠AOB，度數和小弧 AB 相同。',
   '找從 A 到 B 且不經過 C 的弧，就是圖中的綠色小弧。把圓周角與同弧的圓心角比較。',
   '同弧的圓周角是圓心角的一半。弧長則占整個圓周的 '+v[0]+'/360。'
  ][s],s===3?['\\angle ACB=\\frac{'+v[0]+'^\\circ}{2}='+number(half)+'^\\circ','L=2\\pi(10)\\frac{'+v[0]+'}{360}\\approx '+number(20*Math.PI*v[0]/360)]:[]];
 }
 if(k==='chord'){
  const d=v[0]*10.2,dx=Math.sqrt(R**2-d**2),M=[210,c[1]+d],C=[210+v[1]*10.2,M[1]],A=[210-dx,M[1]],B=[210+dx,M[1]];
  const body=circle+line(A,B)+dot(c,'O')+dot(A,'A',-1,-12,24)+dot(B,'B',0,5,22)+dot(C,'C',1,7,24)+(s>=1?line(c,M,'var(--green)')+dot(M,'M',-1,-17,25)+'<path d="M210 '+(M[1]-10)+'h10v10" fill="none" stroke="var(--green)" stroke-width="2"/>':'')+(s>=2?line(c,C,'var(--muted)','stroke-dasharray="5 5"'):'');
  return [body,[
   'AB 是圓 O 的弦，C 在弦上。拖曳 B 可以改變弦心距，拖曳 C 可以改變 C 的位置。',
   '從圓心作垂線到弦，垂足 M 會平分弦。弦心距 OM 為 '+v[0]+'。',
   '把 O 與 C 連起來。OM 與 MC 垂直，因此可以用畢氏定理。MC 為 '+v[1]+'；拖到 0 時，C 與 M 重合。',
   '把 OM 和 MC 的平方相加後開根號，得到 OC。'
  ][s],s===3?['OC^2=OM^2+MC^2='+v[0]+'^2+'+v[1]+'^2','OC=\\sqrt{'+number(v[0]**2+v[1]**2)+'}\\approx '+number(Math.hypot(...v))]:[]];
 }
 const A=[v[1]+86,43],B=[92,235],C=[346,235],t=v[0]/100;
 const point=end=>[A[0]+t*(end[0]-A[0]),A[1]+t*(end[1]-A[1])],D=point(B),E=point(C);
 const body=line(A,B)+line(B,C)+line(A,C)+dot(A,'A',1)+dot(B,'B',-1,-17,21)+dot(C,'C',-1,8,21)+(s>=1?dot(D,'D',0,-19,-5)+dot(E,'E'):'')+(s>=2?line(D,E,'var(--green)'):'');
 return [body,[
  'ABC 是大三角形，底邊 BC 長 15。拖曳 A 觀察外部三角形改變。',
  'D 與 E 分別在 AB、AC 上。AD 占 AB 的 '+v[0]+'%。拖曳 D 調整比例。',
  '連接 DE，讓它平行 BC。∠A 共用，平行線也提供相等的對應角。',
  '由 AA 相似可知，DE 與 BC 的比等於 AD 與 AB 的比。'
 ][s],s===3?['\\frac{DE}{BC}=\\frac{AD}{AB}=\\frac{'+v[0]+'}{100}','DE=15\\cdot \\frac{'+v[0]+'}{100}='+number(15*t)]:[]];
}
function mathRoom(key){
 const k=Object.hasOwn(mathInfo,key)?key:'arc',info=mathInfo[k],v=[...info.start];
 let step=0,drag=null;
 main.innerHTML=header('數學教室','拖曳圖上的點，再逐步加入解題需要的線與公式。')+tabs('math',Object.keys(mathInfo),k)+
 '<div class="grid"><section class="card diagram-card">'+svg('',topics[k][1],'geometry')+'<div class="step" id="math-step" aria-live="polite"></div><div class="row block"><button id="back" class="btn">上一步</button><button id="forward" class="btn primary">下一步</button><button id="reset" class="btn">重新開始</button></div></section><aside class="card"><h2>'+topics[k][1]+'</h2><p class="muted micro">可使用觸控、Apple Pencil 或滑桿。數值變化會同步反映在圖上。</p><div class="controls">'+info.sliders.map((a,i)=>rangeHtml(...a,v[i],i)).join('')+'</div><div class="block">'+btn('讀主題講義','study/'+k)+btn('練習這個考點','quiz/'+k,'primary')+'</div></aside></div>';
 const figure=$('.geometry');
 function update(){
  const [body,desc,eq]=geometry(k,step,v);
  figure.innerHTML=body;
  $('#math-step').innerHTML='<span class="pill">第 '+(step+1)+' / '+info.steps.length+' 步</span><h3>'+info.steps[step]+'</h3><p>'+desc+'</p>'+eq.map(x=>'<div><span class="math">'+tex(x)+'</span></div>').join('');
  $('#back').disabled=step===0;$('#forward').disabled=step===info.steps.length-1;
  info.sliders.forEach((a,i)=>{$('#range-'+i).value=v[i];$('#out-'+i).textContent=number(v[i])+a[4];});
 }
 const set=(i,x)=>{
  const [,min,max,inc]=info.sliders[i];
  v[i]=bounds(number(Math.round(x/inc)*inc),min,max);
  if(k==='chord')v[1]=Math.min(v[1],Math.floor(Math.sqrt(100-v[0]**2)*10)/10);
  update();
 };
 $$('[data-range]').forEach(e=>e.oninput=()=>set(Number(e.dataset.range),Number(e.value)));
 $('#back').onclick=()=>{step--;update();};
 $('#forward').onclick=()=>{step++;update();if($('#forward').disabled)$('#back').focus();};
 $('#reset').onclick=()=>{step=0;v.splice(0,2,...info.start);update();};
 figure.onpointerdown=e=>{const handle=e.target.closest('[data-drag]');if(!handle||drag)return;drag={id:e.pointerId,i:Number(handle.dataset.drag)};figure.setPointerCapture(e.pointerId);};
 figure.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(figure.getScreenCTM().inverse());
  const i=drag.i,angle=Math.atan2(pos.y-144,pos.x-210)*180/Math.PI;
  if(k==='arc')set(i,i===0?2*(angle+90):angle<0?(pos.x<210?150:30):angle);
  if(k==='chord')set(i,i===0?(pos.y-144)/10.2:(pos.x-210)/10.2);
  if(k==='similarity')set(i,i===0?(pos.y-43)/192*100:pos.x-86);
 };
 const stop=e=>{if(drag?.id===e.pointerId)drag=null;};
 figure.onpointerup=figure.onpointercancel=figure.onlostpointercapture=stop;
 update();
}
const physics={
 work:{sliders:[['推力 F',0,100,1,' N',20],['水平位移 s',0,20,.5,' m',5],['時間 t',1,20,.5,' 秒',5]],memo:'功＝沿位移方向的力乘距離。功率＝每秒做多少功。焦耳記做了多少，瓦特記做得多快。',scene:'沿水平推力移動箱子。兩人做相同的功，花時間較少的人平均功率較大。只提著書包水平走時，向上支持力對書包做的功為零。'},
 energy:{sliders:[['質量 m',.5,10,.5,' kg',2],['速率 v',0,20,.5,' m/s',4],['離地高度 h',0,12,.5,' m',5]],memo:'動能看速率的平方。重力位能看選定基準面到物體的高度。速率加倍，動能變四倍。',scene:'把球舉高會增加重力位能。把球擲得更快會增加動能。模型以地面為位能零點，取 g＝10 m/s²。'},
 conserve:{sliders:[['質量 m',.5,10,.5,' kg',2],['起始高度 H',1,12,.5,' m',5],['已下落比例',0,100,1,'%',60]],memo:'先找起點的總能量，再看減少的位能去了哪裡。',scene:'球由靜止落下，忽略空氣阻力，取 g＝10 m/s²。位能轉成動能。存在阻力時，部分力學能會轉成內能。'},
 newton:{sliders:[['質量 m',.5,10,.5,' kg',2],['水平合力 F',-40,40,1,' N',8],['經過時間 t',0,8,.5,' 秒',2]],memo:'第一定律看合力為零，第二定律看合力與加速度，第三定律先圈出兩個受力物體。',scene:'由靜止開始，水平合力固定。合力為零時會維持原運動狀態。兩物體互推時，作用力與反作用力分別落在不同物體。'},
 orbit:{sliders:[['運動物體質量 m',.5,20,.5,' kg',2],['切線速率 v',0,20,.5,' m/s',6],['半徑／球心距 r',1,12,.5,' m',4],['另一物體質量 M',1,40,1,' kg',10]],memo:'速率加倍，所需向心力變四倍。兩球距離加倍，萬有引力剩四分之一。',scene:'比較維持指定圓周運動所需的合力與兩物體之間的引力。兩個量可分別計算。萬有引力計算採點質量模型。'}
};
const floor='<path d="M28 231H392" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 5"/>';
const blockFig=(x,y)=>'<rect x="'+(x-22)+'" y="'+(y-36)+'" width="44" height="36" rx="6" fill="var(--accent)"/>';
const ball=(x,y,r=13)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="var(--accent)"/>';
const diagramText=(x,y,t)=>'<text x="'+x+'" y="'+y+'" fill="currentColor" font-size="15">'+t+'</text>';
const arrow=(a,b,color='var(--green)')=>line(a,b,color,'marker-end="url(#force-arrow)"');
const arrowDef='<defs><marker id="force-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 10 5 0 10Z" fill="var(--green)"/></marker></defs>';
function energyFig(kinetic,potential,ref,x=112){
 const pole=s=>s?100*s/Math.max(1,ref):0;
 return '<rect x="245" y="'+(214-pole(kinetic))+'" width="46" height="'+pole(kinetic)+'" rx="3" fill="var(--accent)"/><rect x="318" y="'+(214-pole(potential))+'" width="46" height="'+pole(potential)+'" rx="3" fill="var(--green)"/>'+diagramText(249,252,'動能')+diagramText(316,252,'重力位能')+line([x,39],[x,231],'var(--border)');
}
function experiment(k,v,p){
 const [a,b,c,d]=v;
 if(k==='work'){
  const x=74+b*13*p,y=231,work=a*b;
  return [floor+blockFig(x,y)+(a?arrow([x+23,y-19],[x+41+a*.28,y-19]):'')+diagramText(27,261,'水平位移 '+number(b*p)+' m'),
   ['W=Fs='+a+'\\cdot '+b+'='+number(work)+'\\,\\mathrm J','P=\\frac{W}{t}=\\frac{'+number(work)+'}{'+c+'}='+number(work/c)+'\\,\\mathrm W']];
 }
 if(k==='energy'){
  const ek=.5*a*b*b,ep=10*a*c;
  return [floor+energyFig(ek,ep,Math.max(ek,ep))+ball(75+(b?p*71:0),214-c*13,10+Math.sqrt(a))+diagramText(26,262,'以地面為基準面'),
   ['E_k=\\frac12 mv^2=\\frac12('+a+')('+b+')^2='+number(ek)+'\\,\\mathrm J','E_p=mgh='+a+'\\cdot10\\cdot'+c+'='+number(ep)+'\\,\\mathrm J']];
 }
 if(k==='conserve'){
  const h=b*(1-c/100*p),ek=a*10*(b-h),ep=a*10*h;
  return [floor+energyFig(ek,ep,a*10*b)+ball(112,215-h*13,10+Math.sqrt(a))+diagramText(30,262,'離地 '+number(h)+' m'),
   ['E_p=mgh='+a+'\\cdot10\\cdot'+number(h)+'\\approx '+number(ep)+'\\,\\mathrm J','E_k=mg(H-h)\\approx '+number(ek)+'\\,\\mathrm J','E_k+E_p='+number(a*10*b)+'\\,\\mathrm J']];
 }
 if(k==='newton'){
  const aNet=b/a,t=c*p,dis=.5*aNet*t*t,x=210+bounds(dis*7,-146,146);
  return [floor+blockFig(x,231)+(b?arrow([x,171],[x+Math.sign(b)*(26+Math.abs(b)),171]):'')+diagramText(108,263,'示意位置 · '+number(t)+' 秒'),
   ['a=\\frac{F_{\\rm net}}{m}=\\frac{'+b+'}{'+a+'}='+number(aNet)+'\\,\\mathrm{m/s^2}','v=at='+number(aNet*t)+'\\,\\mathrm{m/s}','\\Delta x=\\tfrac12at^2='+number(dis)+'\\,\\mathrm m']];
 }
 const radius=44+c*6,center=[210,143],deg=-39+p*b*22/c,o=polar(...center,radius,deg);
 const inward=polar(...o,38,deg+180),tangent=polar(...o,37,deg+90);
 return ['<circle cx="210" cy="143" r="'+radius+'" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 5"/>'+ball(...center,15)+ball(...o,9)+(b?arrow(o,inward)+arrow(o,tangent):'')+diagramText(18,268,'徑向指向圓心，速度沿切線'),
  ['F_c=\\frac{mv^2}{r}=\\frac{'+a+'\\cdot '+b+'^2}{'+c+'}='+number(a*b*b/c)+'\\,\\mathrm N','F_g=G\\frac{mM}{r^2}=6.674\\times10^{-11}\\cdot\\frac{'+a+'\\cdot '+d+'}{'+c+'^2}\\approx '+(6.674e-11*a*d/c**2).toExponential(2).replace(/e([+-]?)(\d+)/,'\\times10^{$1$2}')+'\\,\\mathrm N']];
}
function physicsRoom(key){
 const k=Object.hasOwn(physics,key)?key:'work',info=physics[k],v=info.sliders.map(a=>a[5]);
 let frame=0,start=null;
 main.innerHTML=header('理化實驗室','每次改一個條件，觀察圖形、公式和結果怎麼變。')+tabs('physics',Object.keys(physics),k)+
 '<div class="grid"><section class="card diagram-card">'+svg('',topics[k][1]+'示意圖')+'<div class="row block"><button class="btn" id="play">'+icon('play')+' 播放變化</button><button class="btn" id="physics-reset">重設數值</button></div><div id="calc" class="block"></div></section><aside class="card"><h2>'+topics[k][1]+'</h2><div class="controls">'+info.sliders.map((a,i)=>rangeHtml(...a.slice(0,5),v[i],i)).join('')+'</div><div class="step"><h3>公式記憶</h3><p>'+info.memo+'</p></div><p class="block">'+info.scene+'</p><div class="block">'+btn('讀主題講義','study/'+k)+btn('練習這個考點','quiz/'+k,'primary')+'</div></aside></div>';
 const figure=$('.figure'),calc=$('#calc'),play=$('#play');
 function update(p=1,showCalc=true){
  const [body,eq]=experiment(k,v,p);
  figure.innerHTML=arrowDef+body;
  if(showCalc)calc.innerHTML=eq.map(x=>'<div class="result"><span class="math">'+tex(x)+'</span></div>').join('');
 }
 function stop(){cancelAnimationFrame(frame);start=null;play.innerHTML=icon('play')+' 播放變化';}
 function animate(ms){
  if(!figure.isConnected)return;
  start??=ms;
  const p=Math.min(1,(ms-start)/1550);
  update(p,p===1);
  if(p<1)frame=requestAnimationFrame(animate);else stop();
 }
 play.onclick=()=>{
  if(start!==null){stop();update();return;}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){update();note('已更新至最終狀態。');return;}
  play.textContent='停止播放';start=performance.now();frame=requestAnimationFrame(animate);
 };
 function set(i,val){v[i]=val;$('#range-'+i).value=val;$('#out-'+i).textContent=number(val)+info.sliders[i][4];}
 $$('[data-range]').forEach(e=>e.oninput=()=>{stop();set(Number(e.dataset.range),Number(e.value));update();});
 $('#physics-reset').onclick=()=>{stop();info.sliders.forEach((a,i)=>set(i,a[5]));update();};
 update();
}
