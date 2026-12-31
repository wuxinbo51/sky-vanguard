// node tests/forgeDuels280.cjs campaign.html
// Boundary and packet fixtures. Positioning and HP changes here are for
// targeted state coverage. Full sorties use normal controls separately.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const bb=forge.boss,info=bb.view,data=bb.snapshot,copy=v=>JSON.parse(JSON.stringify(v));
function place(v,o,alt=0,boost=0){Object.assign(v,{x:o.x,y:o.y,alt,inv:0,boost})}
function valid(paint=false){
 const before=copy(data());
 assert(bb.read(before),'invalid own packet '+JSON.stringify(before));
 assert.deepEqual(copy(data()),before);
 if(paint){draw();assert.deepEqual(copy(data()),before)}
 const z=info();assert(!bb.hint().includes('undefined')&&bb.phase());
 assert(Number.isFinite(z.hand+z.jaw+z.pulseX+z.pulseY+z.power+z.sosX+z.sosY))
}
function bad(field,value){
 const i=Object.keys(info()).slice(0,data().length).indexOf(field);
 assert(i>=0,'unknown wire field '+field);
 const a=copy(data()),b=copy(a);b[i]=value;
 assert(!bb.read(b),'accepted corrupt '+field+'='+value+' '+JSON.stringify(b));
 assert.deepEqual(copy(data()),a)
}
function guest(compact=true){
 const a=copy(data()),before=forge.snapshot();
 const pkt=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,pkt);
 assert.equal(link.lastSnapshotSeq,pkt.seq);assert.deepEqual(copy(data()),a);
 assert.deepEqual(copy(forge.snapshot()),copy(before));valid(true)
}
function stage(n,host=false,locked=false){
 level=n;state='play';coopMode=host;link=host?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999;kills=spawned=N-1;valid();
 if(!locked)missionObjects.forEach(o=>o.done=true);
 assert(spawn(468));place(p,{x:468,y:281});
 if(host)place(ally,{x:600,y:279},1);
 assert(info().e===foes[0]&&info().stage===1&&info().mode===1);valid();
 return foes[0]
}
let hz=60;
function frame(){
 time+=1/hz;fieldTick(1/hz);valid()
}
function until(test){
 for(let k=0;k<hz*15;k++){
  assert.equal(state,'play','premature result '+level+'/'+time);
  const z=info();if(test(z))return z;
  frame()
 }
 assert.fail('unreached '+test+' '+data())
}
const mode=m=>until(z=>z.mode===m);
const aiming=()=>mode(level===75?3:5);
const ready=()=>until(z=>!z.readyIn);
function core(e,reflected=false){
 bb.takeHit(e,{x:e.x,y:e.y,team:'player',vx:0,vy:-465,r:4,remote:!!link,reflected});valid()
}
function shoot(z=info(),team='player',offset=0,reflected=false){
 return bb.intercept({x:z.x+42,y:z.y+offset,r:4,life:.5,vx:461,vy:0,team,remote:!!link,reflected},z.x-45,z.y+offset)
}
function discharge(z=info()){
 const n=z.hits;
 assert(n&&!z.readyIn);assert(!shoot(z,'enemy'));assert(!shoot(z,'player',31));
 assert(shoot(z,'player',0,true));assert.equal(info().hits,Math.max(0,n-2));
 while(info().hits)assert(shoot());
 assert(!shoot());assert.equal(info().mode,4);
 assert(info().live&&!info().dashed);valid()
}
function dodge(){place(p,{x:467,y:338},1);if(link)place(ally,{x:619,y:324},1)}
function counter(method='dash',v=p,avoid=true){
 const z=aiming();assert(z.readyIn>0&&!shoot());
 assert(navSafe(p,z.x,z.y)&&!thumbZone(z,25),'bad core '+JSON.stringify(z));
 if(z.fork)assert(navSafe(p,z.fork.x,z.fork.y)&&!thumbZone(z.fork,25));
 if(avoid)dodge();
 ready();
 if(method==='shot')discharge();
 else{
  place(v,method==='rewind'?z.fork:z,0,.2);frame();
  assert.equal(info().mode,4);assert(info().live&&info().dashed);
  assert.equal(info().receiver,v===p?1:2);assert.equal(!!info().blue,method==='rewind');
  v.boost=0
 }
 assert.equal(bb.danger(v),Infinity)
}
function first(n,host=false){
 const e=stage(n,host,true);mode(2);
 core(e,true);assert.equal(e.hp,e.maxHp);
 missionObjects.forEach(o=>o.done=true);
 const z=aiming();assert(z.e.y>=89&&navSafe(p,z.e.x,z.e.y));
 bad('x',z.x+3);bad('armed',0);bad('kind',n===75?5:3);bad('echoCount',5);
 bad('last',2);bad('mode',8);bad('strikeX',12);bad('sosHits',1);bad('side',0);
 bad('live',1);bad('bonus',-1);bad('round',0);bad('turn',Infinity);
 counter('shot');mode(8);
 const hp=e.maxHp*(n===75?.5:2/3);e.hp=hp+1;core(e,true);
 assert.equal(e.hp,hp);assert.equal(e.acePhase,2);
 return e
}
function finishForge(e){
 const hp=e.hp;core(e,true);assert.equal(e.hp,hp,'previous projectile skipped windup');
 for(let k=0;k<4*hz&&state==='play';k++){frame();core(e)}
 assert.equal(state,'win');assert.equal(kills,N);valid();
 assert.equal(info().mode,0);assert(info().strikeX>0&&info().strikeY>0)
}
function jaws(host=false){
 const e=first(75,host);
 const z=aiming();assert(z.yaw!==0);
 const ux=Math.cos(z.yaw),uy=Math.sin(z.yaw);
 const test=(l,b)=>bb.danger({x:z.x+l*ux-b*uy,y:z.y+l*uy+b*ux});
 assert(Number.isFinite(test(0,36.99)));assert.equal(test(0,37.01),Infinity);
 assert(Number.isFinite(test(-226.99,0)));assert.equal(test(227.01,0),Infinity);
 assert(z.jaw>130);
 counter('dash',host?ally:p);
 const k=aiming();assert.equal(k.round,2);assert.equal(k.yaw,-z.yaw);assert.notEqual(k.x,z.x);
 e.hp=10;core(e,true);assert.equal(e.hp,10,'skipped threshold');
 counter();const v=mode(8);
 assert(v.turbo>1.5&&v.flags===2&&v.chain===2);
 assert(forge.achieved()&&forge.exReady());
 core(e,true);assert.equal(e.hp,9);
 assert(info().last===1&&info().total===2);
 return e
}
function clockBoss(host=false){
 const e=first(80,host);
 for(let stage=2;stage<=3;stage++){
  let previous;
  for(let i=1;i<=stage;i++){
   const z=aiming();
   assert.equal(z.stage,stage);assert.equal(z.round,i);
   assert.equal(z.echoes.length,host?2:1);
   assert(z.echoIn>0&&z.echoIn<z.readyIn);
   assert(!z.fork);assert(Math.abs(Math.hypot(z.x-z.cx,z.y-z.cy)-126)<.01);
   if(previous!==undefined)assert.equal(z.dir,-previous);
   previous=z.dir;
   assert.equal(bb.danger(z.echoes[0]),z.echoIn);bad('echoAt',z.end);
   dodge();ready();assert(!info().echoes.length);
   const dx=Math.cos(z.goal),dy=Math.sin(z.goal);
   const test=(l,b)=>bb.danger({x:z.cx+l*dx-b*dy,y:z.cy+l*dy+b*dx});
   assert(Number.isFinite(test(25,26.99)));assert.equal(test(25,27.01),Infinity);
   assert(Number.isFinite(test(152.99,0)));assert.equal(test(153.01,0),Infinity);
   discharge()
  }
  const v=mode(8);assert.equal(v.chain,stage);
  e.hp=stage===2?e.maxHp/3+1:10;core(e,true)
 }
 assert(forge.achieved()&&forge.exReady());
 const z=aiming();assert.equal(z.last,1);assert.equal(e.hp,9);
 assert(z.fork&&z.fork.x+z.x===2*z.cx);assert.equal(z.fork.y,z.y);
 assert(!shoot(z));core(e,true);assert.equal(e.hp,9);
 return e
}
function lostSequence(n){
 const e=stage(n);aiming();dodge();
 const z=mode(8);assert(z.sosHits>0&&!z.chain&&!z.bonus);
 core(e,true);assert.equal(e.hp,e.maxHp);return e
}
for(hz of [30,60,120]){
 for(const host of [false,true]){
  const e=jaws(host);
  counter();counter('dash',host?ally:p);
  const z=mode(8);assert.equal(z.fin,2);assert.equal(z.bonus,8);assert(z.turbo);
  finishForge(e);assert(forge.ready());assert.equal(forge.snapshot()[5],1);
  const k=clockBoss(host);base.hp=2;
  counter(host?'rewind':'dash',host?ally:p);
  assert.equal(base.hp,host?3:2);
  const t=mode(8);assert.equal(t.fin,2);assert.equal(t.power,0);assert.equal(t.blue,+host);
  finishForge(k);assert(forge.ready())
 }
 for(const n of [75,80]){
  const e=n===75?jaws():clockBoss();
  if(n===75)counter('shot');
  counter('shot');const q=mode(8);assert.equal(q.fin,1);
  finishForge(e);assert(!forge.ready(),'ordinary shot counted as a dash');
  lostSequence(n);const z=info();const hp=base.hp;
  assert(shoot({x:z.sosX,y:z.sosY},'player',0,true));
  assert(!info().sosHits&&info().bonus===4);assert.equal(base.hp,hp);
  assert(!forge.achieved());valid();
  lostSequence(n);base.hp=2;base.shield=0;
  until(q=>!q.sosHits);assert.equal(base.hp,1);
  lostSequence(n);base.hp=1;base.shield=0;
  for(let i=0;i<3*hz&&state==='play';i++)frame();
  assert.equal(state,'lost');assert.equal(base.hp,0);valid();
  stage(n);const a=aiming();place(p,a,0,.2);frame();assert(!info().live,'early dash');p.boost=0;
  ready();place(p,a,1,.22);frame();assert(!info().live,'air dash');
  place(p,{x:a.x+41.1,y:a.y},0,.22);frame();assert(!info().live,'too far');
  place(p,{x:a.x+40.9,y:a.y},0,.22);frame();assert(info().live,'dash at edge');
  stage(n);const w=aiming();const armor=p.hp;
  place(p,w);mode(4);assert.equal(p.hp,armor-1);
  assert(!info().live)
 }
 // One ranged stop in stage two leaves one arm active. A player who
 // dashes a core instead can still force the opening without a rescue.
 for(const rescue of [false,true]){
  const e=first(75);
  counter('shot');aiming();dodge();
  const z=mode(8);assert.equal(z.sosHits,2);assert.equal(z.chain,1);
  core(e,true);assert.equal(e.hp,e.maxHp/2);
  if(rescue){
   const q={x:z.sosX,y:z.sosY};assert(shoot(q));assert.equal(info().sosHits,1);
   assert(shoot(q));assert.equal(info().bonus,4);assert.equal(info().sosHits,0);
   core(e);assert.equal(e.hp,e.maxHp/2-5)
  }else{
   base.hp=3;base.shield=0;until(q=>!q.sosHits);
   assert.equal(base.hp,2);assert.equal(info().mode,1);
   core(e,true);assert.equal(e.hp,e.maxHp/2)
  }
 }
 first(75);counter();aiming();dodge();
 assert.equal(mode(8).sosHits,0);
 const k=clockBoss();base.hp=2;
 counter('rewind');mode(8);assert.equal(base.hp,3);
 const second=aiming();assert.equal(second.last,1);assert(second.repaired);
 counter('rewind');mode(8);assert.equal(base.hp,3);finishForge(k);assert(forge.ready());
 first(80);const v=aiming();place(p,v.echoes[0]);ready();assert.equal(p.hp,3);assert.equal(info().clean,0);
 first(80);const f=aiming();place(p,f.echoes[0],1);ready();assert.equal(p.hp,4);
 for(const compact of [false,true]){
  for(const n of [75,80]){
   stage(n,true);aiming();guest(compact);
   stage(n,true);counter('dash',ally);guest(compact);
   stage(n,true);aiming();dodge();mode(8);guest(compact)
  }
  clockBoss(true);guest(compact);
  clockBoss(true);counter('rewind',ally);mode(8);guest(compact);
  jaws(true);counter();counter();mode(8);guest(compact)
 }
}
console.log('PASS 75 magnet, crossing jaws and overload, 80 echoes, reversing hands and both finales, armour, rescue, losses, double pilot, guest transfer and invalid data at 30/60/120 Hz');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
