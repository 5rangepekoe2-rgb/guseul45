'use strict';
const Lotto=(()=>{
 const pool=Array.from({length:45},(_,i)=>i+1);
 const sort=a=>a.slice().sort((a,b)=>a-b);
 function shuffle(arr){
  const u=new Uint32Array(1),a=arr.slice();
  for(let i=a.length;i>1;i--){
   const bound=Math.floor(4294967296/i)*i;
   do{crypto.getRandomValues(u)}while(u[0]>=bound);
   const j=u[0]%i;
   [a[j],a[i-1]]=[a[i-1],a[j]];
  }
  return a;
 }
 function valid(s){
  const {mode,k,fixed,omit}=s;
  if(!['spread','random'].includes(mode)||!Number.isInteger(k)||k<1||k>5||!Array.isArray(fixed)||!Array.isArray(omit))return false;
  const all=fixed.concat(omit);
  return fixed.length<=5&&all.every(x=>pool.includes(x))&&new Set(all).size===all.length&&45-all.length>=(6-fixed.length)*(mode==='spread'?k:1);
 }
 function generate(s){
  if(!valid(s))throw Error('조건에 맞는 번호가 부족해요.');
  const {mode,k,fixed,omit}=s;
  const a=shuffle(pool.filter(n=>!fixed.includes(n)&&!omit.includes(n))),q=6-fixed.length;
  const rows=[],known=new Set();
  while(rows.length<k){
   const vals=mode==='spread'?a.splice(0,q):shuffle(a).slice(0,q);
   const row=shuffle([...fixed,...vals]),key=sort(row).join();
   if(!known.has(key)){rows.push(row);known.add(key)}
  }
  return rows;
 }
 function odds(k,mode){
  const N=8145060,W=194130;
  let p=1;
  for(let i=0;i<k;i++)p*=(N-W-i)/(N-i);
  return (mode==='spread'?(W*k-200*k*(k-1))/N:1-p)*100;
 }
 function grade(row,record){
  const hits=row.filter(n=>record.slice(1,7).includes(n)).length;
  return hits===6?1:hits===5?(row.includes(record[7])?2:3):hits===4?4:hits===3?5:0;
 }
 function nextRound(time=Date.now()){
  return Math.max(1,2+Math.floor((time-Date.UTC(2002,11,7,11,35))/604800000));
 }
 return {pool,sort,shuffle,generate,valid,odds,grade,nextRound};
})();
if(typeof module!=='undefined')module.exports=Lotto;
