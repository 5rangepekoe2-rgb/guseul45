'use strict';
const tones=['#ffbc16','#2ca7ff','#ff4751','#b2bdcd','#34d681'];
const color=n=>tones[Math.floor((n-1)/10)];
// Light, materials and numerals are prerendered once, then projected into the globe.
function sphere(n,size=136){
 const c=document.createElement('canvas');c.height=c.width=size;
 const g=c.getContext('2d');g.scale(size/100,size/100);
 function disc(x,y,r,fill){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill()}
 function shine(x,y,r,stops){const a=g.createRadialGradient(x,y,0,x,y,r);stops.forEach(([f,v])=>a.addColorStop(f,v));return a}
 disc(50,50,49,color(n));
 disc(50,50,49,shine(38,25,76,[[0,'#ffffff8a'],[.5,'#ffffff00'],[.75,'#00042033'],[.93,'#030921a6'],[1,'#bfedff60']]));
 disc(50,49,29,shine(36,32,54,[[0,'#fff'],[.57,'#fafafa'],[1,'#a8afc0']]));
 g.textAlign='center';g.textBaseline='middle';g.font='800 39px Arial,sans-serif';g.fillStyle='#0c1421';g.fillText(n,50,51);
 g.save();g.translate(28,13);g.rotate(-.5);g.scale(1,.38);disc(0,0,12,'#ffffffce');g.restore();
 g.beginPath();g.arc(50,50,47,.1,1.2);g.strokeStyle='#ffffff75';g.lineWidth=1.5;g.stroke();
 return c;
}
const Sfx=(()=>{
 let audio,bus,noise,hum,enabled=false;
 function enable(on){
  enabled=on;
  if(!on){if(bus)bus.gain.value=0;return}
  try{
   if(!audio){
    audio=new (window.AudioContext||window.webkitAudioContext)();
    bus=audio.createGain();bus.connect(audio.destination);
    noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const p=noise.getChannelData(0);for(let i=0;i<p.length;i++)p[i]=Math.random()*2-1;
   }
   audio.resume().catch(()=>{});bus.gain.value=.63;
  }catch{enabled=false}
 }
 function tap(hz,dur=.1,level=.12){
  if(!enabled)return;
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.64,t+dur);
  v.gain.setValueAtTime(level,t);v.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(v);v.connect(bus);o.start();o.stop(t+dur);
 }
 function wind(on){
  if(hum){hum.stop();hum=null}
  if(!on||!enabled)return;
  hum=audio.createBufferSource();hum.buffer=noise;hum.loop=true;
  const f=audio.createBiquadFilter(),v=audio.createGain();
  f.type='lowpass';f.frequency.value=980;v.gain.value=.11;
  hum.connect(f);f.connect(v);v.connect(bus);hum.start();
 }
 return {enable,wind,tap};
})();
const Machine=(()=>{
 const canvas=document.getElementById('machine'),ctx=canvas.getContext('2d');
 const TAU=2*Math.PI,center=478,R=329,B=49,limit=R-B;
 const skins=[null,...Lotto.pool.map(n=>sphere(n))];
 let bodies=[],anim=0,busy=false,active,job,head,prev,elapsed=0,index=0,step=0,target,thud=0;
 let hero,part=0;
 // 3D sphere collisions, centrifugal airflow, gravity and a central upward jet.
 function fill(list){
  bodies=[];
  for(const n of Lotto.shuffle(list)){
   for(let j=0;j<1200;j++){
    const [x,y,z]=[0,1,2].map(()=>(Math.random()*2-1)*limit);
    if(x*x+y*y+z*z>limit*limit||bodies.some(b=>(b.x-x)**2+(b.y-y)**2+(b.z-z)**2<(B*2)**2))continue;
    bodies.push({n,x,y,z,vx:0,vy:0,vz:0,a:Math.random()-.5});break;
   }
  }
 }
 function tick(dt,on){
  const drag=Math.exp(-(on?.56:2.8)*dt);
  for(const a of bodies){
   const lift=Math.exp(-(a.x*a.x+a.z*a.z)/27500);
   a.vx+=(on?(-a.z*3.3+Math.sin(a.n*8+elapsed*6)*720-a.x*a.y*.019):0)*dt;
   a.vy+=(on?1570-lift*6900+450*Math.cos(a.n*5+elapsed*7):1970)*dt;
   a.vz+=(on?(a.x*3+580*Math.cos(a.n+elapsed*5)-a.z*a.y*.018):0)*dt;
   a.vx*=drag;a.vy*=drag;a.vz*=drag;
   a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;
   a.a+=a.vx*.008*dt;
  }
  for(let pass=0;pass<2;pass++){
   for(let i=0;i<bodies.length;i++){
    const a=bodies[i];
    for(let j=0;j<i;j++){
     const b=bodies[j],dx=a.x-b.x,dy=a.y-b.y,dz=a.z-b.z,sq=dx*dx+dy*dy+dz*dz;
     if(sq>=4*B*B)continue;
     const d=Math.sqrt(sq)||.01,u=dx/d,v=dy/d,w=dz/d,h=(2*B-d)*.5;
     a.x+=u*h;a.y+=v*h;a.z+=w*h;b.x-=u*h;b.y-=v*h;b.z-=w*h;
     const k=Math.min(0,(a.vx-b.vx)*u+(a.vy-b.vy)*v+(a.vz-b.vz)*w)*(on?.965:.54);
     a.vx-=k*u;a.vy-=k*v;a.vz-=k*w;b.vx+=k*u;b.vy+=k*v;b.vz+=k*w;
    }
   }
   for(const a of bodies){
    const sq=a.x*a.x+a.y*a.y+a.z*a.z;
    if(sq<limit*limit)continue;
    const d=Math.sqrt(sq),x=a.x/d,y=a.y/d,z=a.z/d,q=Math.max(0,a.vx*x+a.vy*y+a.vz*z)*(on?1.88:1.18);
    a.x=x*limit;a.y=y*limit;a.z=z*limit;
    a.vx-=q*x;a.vy-=q*y;a.vz-=q*z;
   }
  }
 }
 function paintBall(img,x,y,r,a=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.drawImage(img,-r,-r,2*r,2*r);ctx.restore();
 }
 function aura(x,y,r,col){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 function point(b){
  const p=1+b.z/1750;
  return [500+p*b.x,center+p*b.y,B*(1+b.z/1070)];
 }
 function paint(on){
  ctx.setTransform(.96,0,0,.96,0,0);ctx.clearRect(0,0,1000,1500);
  ctx.save();ctx.beginPath();ctx.arc(500,center,345,0,TAU);ctx.clip();
  if(on){
   aura(500,790,300,'#02cdffb0');
   for(let i=0;i<28;i++){
    const p=(elapsed*1.3+i*.61)%1,x=500+Math.sin(i*2.4+elapsed)*(40+p*156),y=780-p*480;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(x-500)*.1,y-24);ctx.strokeStyle='#a5edff5e';ctx.lineWidth=3;ctx.stroke();
   }
  }
  for(const b of bodies.slice().sort((a,b)=>a.z-b.z)){
   const [x,y,r]=point(b);
   ctx.fillStyle='#03040e55';ctx.beginPath();ctx.arc(x+2,y+4,r,0,TAU);ctx.fill();
   ctx.globalAlpha=Math.min(1,.95+b.z/960);
   paintBall(skins[b.n],x,y,r,b.a);
  }
  ctx.globalAlpha=1;
  for(const a of [3.35,5.27]){
   ctx.beginPath();ctx.arc(500,center,325,a,a+.58);ctx.lineWidth=16;ctx.strokeStyle='#ccf2ff38';ctx.stroke();
  }
  ctx.restore();
  if(!active)return;
  const p=part,ease=v=>v*v*(3-2*v);
  let [x,y,r]=point(active),alpha=1;
  if(p<.28){
   const q=ease(p/.28);x+=(500-x)*q;y+=(154-y)*q;r+=(39-r)*q;
   alpha=Math.min(1,(.28-p)*30);
  }else if(p<.37){
   x=500;y=154-102*(p-.28)/.09;r=36;alpha=.6;
  }else{
   const q=Math.min(1,(p-.37)/.22);
   y=52+416*(1-(1-q)**2);x=500;r=37+163*ease(q)+Math.sin(q*Math.PI)*35;
   const a=Math.min(1,(p-.37)*7,Math.max(0,(.82-p)*9));
   ctx.fillStyle='rgba(2,7,20,'+a*.64+')';ctx.fillRect(0,0,1000,1000);
   if(a>0){
    ctx.globalAlpha=a;aura(x,y,440,'#ffa13a');
    for(let i=0;i<38;i++){
     const t=i*2.4,d=165+(i*43%113)+q*62;
     ctx.beginPath();ctx.moveTo(x+d*Math.cos(t),y+d*Math.sin(t));
     ctx.lineTo(x+(d+22+i%6*7)*Math.cos(t),y+(d+22+i%6*7)*Math.sin(t));
     ctx.strokeStyle=i%3?'#ffd680':'#fff6ce';ctx.lineWidth=2+i%4;ctx.stroke();
    }
   }
   if(p>.76){
    const q=ease((p-.76)/.24);
    x+=(target.x-x)*q;y+=(target.y-y)*q;r+=(target.r-r)*q;
   }
  }
  ctx.globalAlpha=alpha;
  paintBall(p<.37?skins[active.n]:hero,x,y,r,p<.37?active.a*(1-p/.37):Math.sin(p*TAU)*.07);
  ctx.globalAlpha=1;
 }
 function reset(){fill(Lotto.pool);active=null;paint(false)}
 function group(){
  let list=Lotto.pool;
  if(job.mode==='spread')list=list.filter(n=>job.fixed.includes(n)||!job.rows.slice(0,index).flat().includes(n));
  fill(list);step=0;part=0;active=null;elapsed=0;head=index===0?1.4:.65;
  job.render(index,0);Sfx.wind(true);
 }
 function end(){
  if(!busy)return;
  busy=false;cancelAnimationFrame(anim);active=null;Sfx.wind(false);
  const removed=job.mode==='spread'?job.rows.flat():job.rows.at(-1);
  fill(Lotto.pool.filter(n=>!removed.includes(n)));for(let i=0;i<100;i++)tick(.01,false);
  paint(false);job.finish();
 }
 function frame(now){
  if(!busy)return;
  const dt=Math.min(.054,(now-prev)*.001);prev=now;
  elapsed+=dt;
  const steps=Math.ceil(dt*100);
  for(let j=0;j<steps;j++)tick(dt/steps,true);
  if(elapsed>thud){Sfx.tap(260+Math.random()*440,.052,.024);thud=elapsed+.085+Math.random()*.16}
  const duration=job.full?1.54:index===0?1.15:.41;
  const p=(elapsed-head)/duration;
  if(p>=0&&!active){
   const n=job.rows[index][step];
   document.getElementById('status').textContent='ABCDE'[index]+' 게임  ·  '+(step+1)+'번째 공';
   active=bodies.find(a=>a.n===n)||{n,x:0,y:0,z:0,a:0};
   bodies=bodies.filter(a=>a!==active);hero=sphere(n,440);
   const slot=document.getElementById('rail').children[step].getBoundingClientRect(),rect=canvas.getBoundingClientRect(),scale=1000/rect.width;
   target={x:(slot.left+slot.width/2-rect.left)*scale,y:(slot.top+slot.height/2-rect.top)*scale,r:slot.width*scale/2};
   Sfx.tap(210,.12);
  }
  if(active&&part<.44&&p>=.44){Sfx.tap(110,.26,.32);Sfx.tap(960,.1,.065)}
  part=Math.max(0,p);
  if(part>=1){
   active=null;part=0;step++;head=elapsed+.04;Sfx.tap(550+step*67,.18);
   job.render(index,step);
   if(step===6){
    if(++index>=job.rows.length){end();return}
    group();thud=0;
   }
  }
  paint(true);anim=requestAnimationFrame(frame);
 }
 return {reset,end,start(options,instant){
  job=options;busy=true;thud=0;index=0;
  if(instant){end();return}
  group();prev=performance.now();anim=requestAnimationFrame(frame);
 }};
})();
