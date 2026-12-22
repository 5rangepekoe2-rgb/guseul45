'use strict';
const $=s=>document.querySelector(s),id=s=>document.getElementById(s);
const data=window.DRAWS||[],letters='ABCDE',nameOf=m=>m==='spread'?'번호 분산':'무작위';
const defaults={k:5,mode:'spread',fixed:[],omit:[],sound:false,speed:'auto'};
function read(key,fallback){try{return JSON.parse(localStorage.getItem('gu45.'+key))??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem('gu45.'+key,JSON.stringify(value));return true}catch{return false}}
let pref=read('settings',defaults),saved=read('history',[]),running=false,current=null,toastTimer,selected=data.length,period=30;
if(!pref||!Lotto.valid(pref))pref={...defaults};
if(!Array.isArray(saved))saved=[];
const sheet=id('sheet'),content=id('content');
function toast(msg){clearTimeout(toastTimer);id('toast').textContent=msg;id('toast').hidden=false;toastTimer=setTimeout(()=>id('toast').hidden=true,2400)}
function modal(title,html){
 id('title').textContent=title;content.innerHTML=html;
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;
}
id('close').onclick=()=>sheet.close();
sheet.onclick=e=>{if(e.target===sheet&&e.clientY<sheet.getBoundingClientRect().top)sheet.close()};
function fmtDate(v){const s=String(v);return [s.slice(0,4),s.slice(4,6),s.slice(6)].join('. ')}
function ball(n,cls=''){return '<span class="ball '+cls+'" style="--tone:'+color(n)+'"><span>'+n+'</span></span>'}
function row(values,i,record){
 const rank=record&&Lotto.grade(values,record);
 return '<div class="slip"><b>'+letters[i]+'</b>'+Lotto.sort(values).map(n=>ball(n,!record||record.slice(1,7).includes(n)?'':record[7]===n&&rank===2?'bonus':'miss')).join('')+(record?'<em>'+(rank?rank+'등':'낙첨')+'</em>':'')+'</div>';
}
function drawInfo(d){return '<div class="slip">'+d.slice(1,7).map(n=>ball(n)).join('')+' + '+ball(d[7])+'</div>'}
function rail(values=[]){
 id('rail').innerHTML=Array.from({length:6},(_,i)=>values[i]?ball(values[i]):'<span class="slot '+(running&&values.length===i?'current':'')+'">'+(i+1)+'</span>').join('');
}
function reflect(){
 const x=pref.sound;
 id('audio').innerHTML='<svg><use href="#'+(x?'vol':'mute')+'"/></svg>';
 id('audio').setAttribute('aria-label',x?'소리 끄기':'소리 켜기');id('audio').setAttribute('aria-pressed',String(x));
 id('amount').innerHTML=[1,2,3,4,5].map(n=>'<button aria-label="'+n+'게임" aria-pressed="'+(pref.k===n)+'">'+n+'</button>').join('');
 id('mode').textContent=nameOf(pref.mode)+(pref.fixed.length?' · 고정 '+pref.fixed.length:'')+(pref.omit.length?' · 제외 '+pref.omit.length:'');
 id('note').textContent='1등 확률 '+pref.k+' / 8,145,060  ·  '+(pref.fixed.length||pref.omit.length?'직접 설정':pref.mode==='spread'?'번호 중복 없음':'동일 조합 제외');
}
function reset(){
 current=null;reflect();rail();Machine.reset();
 id('go').textContent='추첨 시작';id('instant').textContent='바로 보기';
 id('status').textContent='제'+Lotto.nextRound()+'회  ·  추첨 준비';
}
id('audio').onclick=()=>{pref.sound=!pref.sound;write('settings',pref);Sfx.enable(pref.sound);Sfx.tap(760);reflect()};
id('amount').onclick=e=>{
 if(!e.target.matches('button')||running)return;
 const next={...pref,k:Number(e.target.textContent)};
 if(!Lotto.valid(next))return toast('제외 번호를 줄이거나 무작위로 바꿔 주세요.');
 pref=next;write('settings',pref);reset();
};
function strategy(){
 let temp={...pref,fixed:pref.fixed.slice(),omit:pref.omit.slice()},tool='fixed';
 modal('추첨 방식','<div id="choices"></div><details id="custom"><summary>고정수와 제외수 설정</summary><div class="picks"><button id="fix">고정</button><button id="exclude">제외</button><button id="clear">초기화</button></div><div id="picker" class="grid"></div></details><p id="explain"></p><button id="apply" class="primary">적용하기</button>');
 id('custom').open=!!(temp.fixed.length+temp.omit.length);
 function refresh(){
  const fixed=temp.fixed.length,omit=temp.omit.length;
  id('choices').innerHTML=['spread','random'].map(m=>'<button class="option '+(temp.mode===m?'chosen':'')+'" data-m="'+m+'" aria-pressed="'+(temp.mode===m)+'">'+(m===temp.mode?'✓ ':'')+nameOf(m)+'<small>'+(m==='spread'?'고정수를 뺀 번호는 다른 줄과 겹치지 않아요.':'각 줄을 따로 뽑고, 똑같은 조합만 다시 뽑아요.')+(!fixed&&!omit?'<br>'+temp.k+'게임 중 5등 이상 한 번 · '+Lotto.odds(temp.k,m).toFixed(3)+'%'+(m==='random'?' (평균)':''):'')+'</small></button>').join('');
  id('fix').textContent='고정 '+fixed;id('exclude').textContent='제외 '+omit;
  id('fix').className=tool==='fixed'?'chosen':'';id('exclude').className=tool==='omit'?'chosen':'';
  id('picker').innerHTML=Lotto.pool.map(n=>{
   const cls=temp.fixed.includes(n)?'fixed':temp.omit.includes(n)?'omit':'';
   return '<button class="'+cls+'" aria-label="'+n+(cls==='fixed'?' 고정':cls?' 제외':'')+'">'+n+'</button>'
  }).join('');
  id('apply').disabled=!Lotto.valid(temp);
  id('explain').textContent=id('apply').disabled?'가능한 번호가 부족해요. 제외 번호를 줄여 주세요.':'6개 조합이 모두 다르면 1등 확률은 같아요. 분산 방식은 여러 줄이 동시에 당첨될 기회가 줄어들 수 있어요.';
 }
 id('choices').onclick=e=>{const b=e.target.closest('[data-m]');if(b){temp.mode=b.dataset.m;refresh()}};
 id('fix').onclick=()=>{tool='fixed';refresh()};id('exclude').onclick=()=>{tool='omit';refresh()};
 id('clear').onclick=()=>{temp.fixed=[];temp.omit=[];refresh()};
 id('picker').onclick=e=>{
  if(!e.target.matches('button'))return;
  const n=+e.target.textContent,was=temp[tool].includes(n);
  if(!was&&tool==='fixed'&&temp.fixed.length>=5){id('explain').textContent='고정수는 5개까지 선택할 수 있어요.';return}
  for(const k of ['fixed','omit'])temp[k]=temp[k].filter(v=>v!==n);
  if(!was)temp[tool].push(n);
  refresh();
 };
 id('apply').onclick=()=>{pref=temp;write('settings',pref);sheet.close();reset()};
 refresh();
}
id('strategy').onclick=strategy;
function setLock(on){
 running=on;
 document.querySelectorAll('nav button,#settings,#strategy,#amount button').forEach(b=>b.disabled=on);
 id('amount').inert=on;
 if(!on)reflect();
 id('instant').hidden=on;
 id('go').textContent=on?'연출 건너뛰기':'새로 추첨';
}
function launch(instant=false,replay=null){
 if(running)return Machine.end();
 if(sheet.open)sheet.close();
 const now=Date.now();
 const entry=replay||{time:now,round:Lotto.nextRound(now),mode:pref.mode,fixed:pref.fixed.slice(),omit:pref.omit.slice(),rows:Lotto.generate(pref)};
 if(!replay){
  saved=[entry,...saved].slice(0,100);entry.local=write('history',saved);
 }
 current=entry;setLock(true);Sfx.enable(pref.sound);
 Machine.start({...entry,full:pref.speed==='full',render(i,k){
  rail(entry.rows[i].slice(0,k));
  id('status').textContent=letters[i]+' 게임  ·  '+(k?k+' / 6':'공 섞는 중');
 },finish(){
  setLock(false);rail(entry.rows.at(-1));id('instant').textContent='결과 보기';
  id('status').textContent='추첨 완료  ·  '+letters[entry.rows.length-1]+' 게임 추출 순서';
  result(entry);
 }},instant||pref.speed==='skip'||matchMedia('(prefers-reduced-motion: reduce)').matches);
}
id('go').onclick=()=>launch();
id('instant').onclick=()=>current?result(current):launch(true);
function result(entry){
 const rec=data[entry.round-1];
 const desc=entry.round+'회 · '+nameOf(entry.mode)+' · '+entry.rows.length+'게임';
 modal('내 번호','<h3>'+desc+'</h3><div class="card">'+entry.rows.map((a,i)=>row(a,i,rec)).join('')+'</div>'+
 (rec?'<b>제'+entry.round+'회 당첨번호</b>'+drawInfo(rec)+'<p>동행복권 공식 결과를 함께 확인하세요.</p>':'<p>'+(entry.local===false?'기기 저장이 차단됐어요. 번호를 복사해 두세요.':'내 번호에 저장했어요. 해당 회차 결과가 들어오면 자동으로 대조해요.')+'</p>')+
 '<div class="tags"><button id="copy">번호 복사</button><button id="again">다시 보기</button><button id="remove">삭제</button></div><button class="primary" id="ok">확인</button>');
 id('ok').onclick=()=>sheet.close();
 id('again').onclick=()=>{tab('draw');launch(false,entry)};
 id('copy').onclick=async()=>{
  const str=desc+'\n'+entry.rows.map((a,i)=>letters[i]+'  '+Lotto.sort(a).join(' ')).join('\n');
  try{await navigator.clipboard.writeText(str);id('copy').textContent='복사 완료'}
  catch{if(!id('textCopy'))content.insertAdjacentHTML('beforeend','<textarea id="textCopy" readonly></textarea>');id('textCopy').value=str;id('textCopy').select()}
 };
 id('remove').onclick=()=>{
  modal('저장한 번호를 삭제할까요?','<p>'+desc+'</p><div class="tags"><button id="cancel">취소</button><button id="delete">삭제하기</button></div>');
  id('cancel').onclick=()=>result(entry);
  id('delete').onclick=()=>{
   saved=saved.filter(r=>r.time!==entry.time);const ok=write('history',saved);
   if(current?.time===entry.time)reset();
   sheet.close();historyPage();toast(ok?'삭제했어요.':'이 기기의 저장 설정을 확인해 주세요.');
  };
 };
}
function historyPage(){
 id('saved').innerHTML=saved.map((entry,i)=>{
  const rec=data[entry.round-1],time=new Date(entry.time).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  return '<button class="card" data-index="'+i+'"><span class="row"><b>'+entry.round+'회 · '+nameOf(entry.mode)+'</b><small>'+time+'</small></span>'+entry.rows.map((r,j)=>row(r,j,rec)).join('')+'<small>'+(rec?'당첨 대조 완료':'결과 대기 중')+'  ·  상세 보기 ›</small></button>';
 }).join('')||'<div class="card">아직 저장한 번호가 없어요.<p>추첨을 시작하면 여기에 기록돼요.</p><button class="primary" id="first">첫 추첨하기</button></div>';
 if(id('first'))id('first').onclick=()=>tab('draw');
}
id('saved').onclick=e=>{const b=e.target.closest('[data-index]');if(b)result(saved[b.dataset.index])};
function report(){
 if(!data.length){id('report').textContent='회차 데이터를 불러오지 못했어요.';return}
 const record=data[selected-1],nums=record.slice(1,7),odd=nums.filter(x=>x%2).length;
 const prev=data[selected-2]?.slice(1,7)||[];
 const turns=data.slice(Math.max(0,selected-period),selected),freq=Array(46).fill(0);
 for(const d of turns)for(const n of d.slice(1,7))freq[n]++;
 const max=Math.max(...freq),options=Array.from({length:data.length},(_,i)=>data.length-i);
 id('report').innerHTML='<div class="card"><div class="row"><select aria-label="회차" id="round">'+options.map(n=>'<option value="'+n+'" '+(selected===n?'selected':'')+'>제'+n+'회</option>').join('')+'</select><small>'+fmtDate(record[0])+'</small></div>'+drawInfo(record)+
 '<small>홀수 '+odd+' · 짝수 '+(6-odd)+'　합계 '+nums.reduce((a,b)=>a+b,0)+(selected>1?'　이월수 '+nums.filter(n=>prev.includes(n)).length:'')+'</small></div>'+
 '<p>수록 범위 1~'+data.length+'회 · <a href="https://www.dhlottery.co.kr/lt645/result" target="_blank" rel="noopener">동행복권에서 확인 ↗</a></p><h3>번호별 출현 횟수</h3><div class="picks" id="range">'+[10,30,100,99999].map(n=>'<button class="'+(n===period?'chosen':'')+'" data-n="'+n+'">'+(n>100?'전체':n+'회')+'</button>').join('')+'</div><p>'+selected+'회까지 '+turns.length+'회 집계 · 보너스 제외<br>과거 빈도는 다음 회차의 당첨 확률을 바꾸지 않아요.</p>'+
 Lotto.pool.slice().sort((a,b)=>freq[b]-freq[a]||a-b).map(n=>'<div class="meter">'+ball(n)+'<div class="track"><div style="width:'+freq[n]*100/max+'%"></div></div><b>'+freq[n]+'회</b></div>').join('');
 id('round').onchange=e=>{selected=+e.target.value;report()};
 id('range').onclick=e=>{if(e.target.dataset.n){period=+e.target.dataset.n;report()}};
}
function tab(t){
 if(running)return;
 document.querySelectorAll('main').forEach(a=>a.hidden=a.id!==t);
 document.querySelectorAll('nav button').forEach(a=>a.dataset.tab===t?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(t==='history')historyPage();
 if(t==='stats')report();
 window.scrollTo(0,0);
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
let installEvent,offline='배포 주소에서 오프라인 저장을 지원해요.';
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
id('settings').onclick=()=>{
 modal('설정과 설치','<h3>추첨 속도</h3><div class="picks" id="speed">'+[['auto','첫 줄만 천천히'],['full','모두 천천히'],['skip','즉시 공개']].map(([v,l])=>'<button class="'+(pref.speed===v?'chosen':'')+'" data-v="'+v+'">'+l+'</button>').join('')+'</div><p>기기에서 동작 줄이기를 켜면 결과를 바로 표시해요.</p><hr><h3>홈 화면에 추가</h3><p>아이폰은 Safari 공유 메뉴에서 홈 화면에 추가를 누르고 웹 앱으로 열기를 켜세요. 안드로이드는 Chrome 메뉴에서 홈 화면에 추가 또는 앱 설치를 선택하세요.</p>'+(installEvent?'<button class="primary" id="install">앱 설치</button>':'')+'<p>'+offline+'</p><hr><h3>구슬45</h3><p>개인용 모의 추첨기입니다. 추첨을 시작할 때 번호가 확정됩니다. 연출 속도와 결과는 무관해요. 기록은 이 브라우저에만 남으며 사이트 데이터를 지우면 사라져요.</p><p>대상 회차는 한국 시간 토요일 20시 35분을 기준으로 바뀌어요. 실제 일정과 다를 수 있어요.</p>');
 id('speed').onclick=e=>{if(!e.target.dataset.v)return;pref.speed=e.target.dataset.v;write('settings',pref);sheet.close();toast('추첨 속도를 변경했어요.')};
 if(id('install'))id('install').onclick=async()=>{await installEvent.prompt();installEvent=null;sheet.close()};
};
if('serviceWorker'in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offline='오프라인 추첨 준비 완료 · 결과 갱신은 인터넷이 필요해요.'}).catch(()=>{offline='오프라인 저장을 사용할 수 없어요.'});
}
reset();
