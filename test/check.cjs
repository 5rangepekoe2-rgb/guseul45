const assert=require('node:assert/strict'),L=require('../site/engine.js');
global.window={};require('../site/draws.js');
const data=window.DRAWS;
assert(data.length>=1255);
for(const [date,...a] of data){
 assert(a.length===7&&new Set(a).size===7&&a.every(n=>L.pool.includes(n)));
 assert.equal(String(date).length,8);
}
for(const mode of ['random','spread'])for(let k=1;k<=5;k++){
 for(let j=0;j<250;j++){
  const fixed=L.pool.slice(0,j%6),omit=[43,44,45];
  const a=L.generate({mode,k,fixed,omit});
  assert.equal(new Set(a.map(r=>L.sort(r).join())).size,k);
  for(const r of a){
   assert.equal(r.length,6);assert.equal(new Set(r).size,6);
   assert(fixed.every(n=>r.includes(n))&&r.every(n=>!omit.includes(n)&&L.pool.includes(n)));
  }
  if(mode==='spread')assert.equal(new Set(a.flat()).size,k*(6-fixed.length)+fixed.length);
 }
}
assert(!L.valid({k:5,mode:'spread',omit:L.pool.slice(0,16),fixed:[]}));
assert.equal(L.odds(5,'spread').toFixed(3),'11.868');
assert.equal(L.odds(5,'random').toFixed(3),'11.362');
const record=[20000101,1,2,3,4,5,6,7];
[[1,2,3,4,5,6],[1,2,3,4,5,7],[1,2,3,4,5,8],[1,2,3,4,7,8],[1,2,3,7,8,9],[1,2,7,8,9,10]].forEach((r,i)=>assert.equal(L.grade(r,record),(i+1)%6));
assert.equal(L.nextRound(Date.UTC(2026,11,19,11,34)),1255);
assert.equal(L.nextRound(Date.UTC(2026,11,19,11,35)),1256);
console.log('Passed 2500 batches, all ranks, odds, dates and '+data.length+' records');
