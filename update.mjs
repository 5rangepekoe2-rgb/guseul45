import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const path='site/draws.js',prefix='window.DRAWS=';
const old=fs.existsSync(path)?JSON.parse(fs.readFileSync(path,'utf8').trim().slice(prefix.length)):[];
async function download(){
 const r=await fetch('https://www.dhlottery.co.kr/lt645/selectPstLt645Info.do?srchLtEpsd=all',{headers:{Referer:'https://www.dhlottery.co.kr/lt645/result',Accept:'application/json'},signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 return r.json();
}
const src=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):await download();
const draws=src.data.list.sort((a,b)=>a.ltEpsd-b.ltEpsd).map((r,i)=>{
 assert.equal(+r.ltEpsd,i+1);
 const date=new Date(Date.UTC(2002,11,7+i*7)).toISOString().slice(0,10).replaceAll('-','');
 assert.equal(String(r.ltRflYmd),date);
 const balls=[1,2,3,4,5,6].map(j=>+r['tm'+j+'WnNo']).sort((a,b)=>a-b);
 balls.push(+r.bnsWnNo);
 assert.equal(new Set(balls).size,7);
 assert(balls.every(v=>Number.isInteger(v)&&v>=1&&v<=45));
 return [Number(date),...balls];
});
assert(draws.length>=Math.max(1255,old.length));
assert.deepEqual(draws.slice(0,old.length),old,'Prior results changed. Check against the source.');
fs.writeFileSync(path,prefix+JSON.stringify(draws)+'\n');
console.log('Validated',draws.length,draws.at(-1));
