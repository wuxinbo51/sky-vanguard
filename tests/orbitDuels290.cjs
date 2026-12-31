// node tests/orbitDuels290.cjs campaign.html
// Boundary and packet fixtures. Positioning and HP changes here are for
// targeted state coverage. Full sorties use normal controls separately.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const bb=orbit.boss,info=bb.view,data=bb.snapshot,copy=v=>JSON.parse(JSON.stringify(v));
function place(v,o,alt=0,boost=0){Object.assign(v,{x:o.x,y:o.y,alt,inv:0,boost})}
function valid(paint=false){
 const before=copy(data());
 assert(bb.read(before),'invalid own packet '+JSON.stringify(before));
 assert.deepEqual(copy(data()),before);
 if(paint){draw();assert.deepEqual(copy(data()),before)}
 const z=info();assert(!bb.hint().includes('undefined')&&bb.phase());
 assert(Number.isFinite(z.x+z.y+z.progress+z.pulseX+z.pulseY+z.power+z.sosX+z.sosY))
}
function bad(field,value){
 const i=Object.keys(info()).slice(0,data().length).indexOf(field);
 assert(i>=0,'unknown wire field '+field);
 const a=copy(data()),b=copy(a);b[i]=value;
 assert(!bb.read(b),'accepted corrupt '+field+'='+value+' '+JSON.stringify(b));
 assert.deepEqual(copy(data()),a)
}
function guest(compact=true){
 const a=copy(data()),before=orbit.snapshot();
 const pkt=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,pkt);
 assert.equal(link.lastSnapshotSeq,pkt.seq);assert.deepEqual(copy(data()),a);
 assert.deepEqual(copy(orbit.snapshot()),copy(before));valid(true)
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
const aiming=()=>mode(level===85?3:5);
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
 assert(!shoot());valid();
 if(level===85)assert(info().mode===4&&info().live&&!info().dashed);
 else assert(info().mode===5&&info().dim&&info().moon.r===64)
}
function dodge(){place(p,{x:467,y:338},1);if(link)place(ally,{x:619,y:324},1)}
function counter(method='dash',v=p){
 const a=aiming();assert(a.readyIn>0&&!shoot());
 assert(navSafe(p,a.x,a.y)&&!thumbZone(a,25),'bad target '+JSON.stringify(a));
 if(a.moon)assert(navSafe(p,a.moon.x,a.moon.y)&&!thumbZone(a.moon,25));
 dodge();let z=ready();
 if(method==='dash'&&z.sparkIn){z=until(t=>t.spark);assert(!z.sparkIn)}
 if(method==='shot')discharge();
 else if(method==='moon'){
  place(v,z.moon);
  const t=time;
  const q=mode(4);
  assert(time-t>=.32-1/hz-1e-7&&time-t<=.32+1/hz+1e-7);
  assert(q.live&&q.blue&&q.cover===1&&!q.dashed);
  assert.equal(q.receiver,v===p?1:2)
 }else{
  place(v,z,0,.22);frame();
  assert.equal(info().mode,4);assert(info().live&&info().dashed);
  assert.equal(info().receiver,v===p?1:2);assert(!info().blue);
  v.boost=0
 }
 assert.equal(bb.danger(v),Infinity)
}
function first(n,host=false){
 const e=stage(n,host,true);mode(2);
 core(e,true);assert.equal(e.hp,e.maxHp);
 missionObjects.forEach(o=>o.done=true);
 const z=aiming();assert(z.e.y>=89&&navSafe(p,z.e.x,z.e.y));
 bad('armed',0);bad('mode',n===85?5:3);bad('wings',1);
 bad('last',2);bad('mode',8);bad('strikeX',12);bad('sosHits',1);bad('side',0);
 bad('live',1);bad('bonus',-1);bad('round',0);bad('turn',Infinity);
 bad('stop',.1);bad('cover',.2);bad('holder',2);bad('dim',1);
 counter(n===85?'shot':'moon');mode(8);
 const hp=e.maxHp*(n===85?.5:2/3);e.hp=hp+1;core(e,true);
 assert.equal(e.hp,hp);assert.equal(e.acePhase,2);
 return e
}
function finishOrbit(e){
 const hp=e.hp;core(e,true);assert.equal(e.hp,hp,'early projectile skipped windup');
 for(let k=0;k<4*hz&&state==='play';k++){frame();core(e)}
 assert.equal(state,'win');assert.equal(kills,N);valid();
 assert.equal(info().mode,0);assert(info().strikeX>0&&info().strikeY>0)
}
function curve(z){
 assert.equal(z.path.length,25);assert.equal(z.path[0].x,z.e.x+z.side*69);
 for(const a of z.path){
  assert(navSafe(p,a.x,a.y)&&!thumbZone(a,24));
  assert.equal(bb.danger(a),z.seconds)
 }
 const a=z.path[0];assert.equal(bb.danger({x:a.x,y:a.y-30.9}),z.seconds);
 assert.equal(bb.danger({x:a.x,y:a.y-31.1}),Infinity);
 const j=Math.min(23,Math.floor(z.progress*24)),r=z.progress*24-j;
 for(const k of ['x','y'])assert(Math.abs(z[k]-z.path[j][k]*(1-r)-z.path[j+1][k]*r)<1e-6)
}
function blades(host=false){
 const e=first(85,host);
 const z=aiming();curve(z);
 counter('dash',host?ally:p);assert.equal(info().wings,z.side<0?1:2);
 const k=aiming();curve(k);assert.equal(k.round,2);assert.equal(k.side,-z.side);
 assert.notEqual(k.path[24].x,z.path[24].x);assert(k.readyIn>z.readyIn);
 assert(k.path.slice(10).every(q=>(q.x-468)*k.side>67),"second blade must hook back along its own flank");
 e.hp=11;core(e,true);assert.equal(e.hp,11,'skipped threshold');
 counter();const v=mode(8);
 assert(v.turbo>1.5&&v.flags===2&&v.chain===2&&v.wings===3);
 assert(orbit.achieved()&&orbit.exReady());
 core(e,true);assert.equal(e.hp,10);
 assert(info().last===1&&info().total===2);curve(info());
 return e
}
function shadow(z){
 const {sun,planet,moon}=z;
 assert(sun&&moon&&planet);assert.equal(moon.r,z.dim?64:46);
 assert((z.x-468)*(moon.x-468)<0);assert(planet.y>sun.y&&planet.y<moon.y);
 assert(Math.abs((planet.x-sun.x)*(moon.y-sun.y)-(planet.y-sun.y)*(moon.x-sun.x))<.001);
 assert.equal(bb.danger({x:moon.x+moon.r-.1,y:moon.y}),Infinity);
 assert.equal(bb.danger({x:moon.x+moon.r+.1,y:moon.y}),z.seconds);
 assert.equal(bb.danger(z),z.seconds);
 for(const q of [z,moon])assert(navSafe(p,q.x,q.y)&&!thumbZone(q,24))
}
function eclipse(host=false){
 const e=first(90,host);
 for(let stage=2;stage<=3;stage++){
  let previous;
  for(let i=1;i<=stage;i++){
   const z=aiming();
   assert.equal(z.stage,stage);assert.equal(z.round,i);shadow(z);
   if(previous!==undefined)assert.equal(z.side,-previous);
   previous=z.side;
   counter(i%2?'moon':'dash',host?ally:p)
  }
  const v=mode(8);assert.equal(v.chain,stage);
  e.hp=stage===2?e.maxHp/3+1:11;core(e,true)
 }
 assert(orbit.achieved()&&orbit.exReady());
 const z=aiming();assert.equal(z.last,1);assert.equal(e.hp,10);
 shadow(z);assert(!shoot(z));core(e,true);assert.equal(e.hp,10);
 return e
}
function lostSequence(n){
 const e=stage(n);aiming();dodge();
 const z=mode(8);assert(z.sosHits===3&&!z.chain&&!z.bonus);
 core(e,true);assert.equal(e.hp,e.maxHp);return e
}
for(hz of [30,60,120]){
 for(const host of [false,true]){
  const e=blades(host);
  counter();counter('dash',host?ally:p);
  const z=mode(8);assert.equal(z.fin,2);assert.equal(z.bonus,9);assert(z.turbo);
  finishOrbit(e);assert(orbit.ready());assert.equal(orbit.snapshot()[5],1);
  const k=eclipse(host);base.hp=2;
  counter('dash',host?ally:p);assert.equal(base.hp,2);
  const t=mode(8);assert.equal(t.fin,2);assert.equal(t.power,0);
  finishOrbit(k);assert(orbit.ready())
 }
 for(const n of [85,90]){
  const e=n===85?blades():eclipse();
  if(n===85)counter('shot');
  counter(n===85?'shot':'moon');const q=mode(8);assert.equal(q.fin,1);
  finishOrbit(e);assert(!orbit.ready(),'wrong route counted as a dash');
  lostSequence(n);const z=info();const hp=base.hp;
  assert(shoot({x:z.sosX,y:z.sosY},'player',0,true));
  assert.equal(info().sosHits,1);
  assert(shoot({x:z.sosX,y:z.sosY}));
  assert(!info().sosHits&&info().bonus===5);assert.equal(base.hp,hp);
  assert(!orbit.achieved());valid();
  lostSequence(n);base.hp=2;base.shield=0;
  until(q=>!q.sosHits);assert.equal(base.hp,1);assert.equal(info().mode,1);
  lostSequence(n);base.hp=1;base.shield=0;
  for(let i=0;i<3*hz&&state==='play';i++)frame();
  assert.equal(state,'lost');assert.equal(base.hp,0);valid();
  stage(n);const a=aiming();place(p,a,0,.2);frame();assert(!info().live,'early dash');p.boost=0;
  ready();place(p,a,1,.22);frame();assert(!info().live,'air dash');
  // Move the host clock in advance to probe the exact moving hitbox.
  const r=n===85?43:42;
  for(const dr of [.11,-.11]){
   time+=1/hz;const b=info();place(p,{x:b.x+r+dr,y:b.y},0,.22);fieldTick(1/hz);
   assert.equal(!!info().live,dr<0,'dash at edge')
  }
  stage(n);const w=aiming();const armor=p.hp;
  place(p,w);mode(4);assert.equal(p.hp,armor-1);
  assert(!info().live)
 }
 // A moving shadow cannot be shared by two pilots for an instant
 // charge. Leaving or taking off cancels the charge. A dimmer sun
 // enlarges the actual collision disc as well as its visible halo.
 stage(90,true);aiming();dodge();ready();place(p,info().moon);
 until(q=>q.cover>.25);
 assert.equal(info().holder,1);place(p,info().moon,1);frame();assert(!info().cover);
 place(p,info().moon);until(q=>q.cover>.25);
 place(ally,info().moon);place(p,info().moon,1);frame();assert.equal(info().holder,2);
 assert(info().cover<.11);dodge();frame();assert(!info().cover);
 discharge();shadow(info());
 const m=info().moon,t=time;place(p,{x:m.x+52,y:m.y});
 const v=mode(4);assert(v.live&&v.blue);assert(time-t<=.18+1/hz+.0001);
 const k=eclipse();base.hp=2;
 counter('moon');mode(8);assert.equal(base.hp,3);
 const second=aiming();assert.equal(second.last,1);assert(second.repaired);
 counter('moon');mode(8);assert.equal(base.hp,3);finishOrbit(k);assert(!orbit.ready());
 first(85);counter();aiming();dodge();
 const rescue=mode(8);assert.equal(rescue.sosHits,3);assert.equal(rescue.chain,1);
 place(p,{x:rescue.sosX,y:rescue.sosY},0,.18);frame();
 assert.equal(info().sosHits,0);assert.equal(info().bonus,5);assert(!orbit.exReady());
 for(const compact of [false,true]){
  for(const n of [85,90]){
   stage(n,true);aiming();guest(compact);
   stage(n,true);counter('dash',ally);guest(compact);
   stage(n,true);aiming();dodge();mode(8);guest(compact)
  }
  stage(90,true);aiming();dodge();ready();place(ally,info().moon);until(q=>q.cover>.2);guest(compact);
  eclipse(true);guest(compact);
  eclipse(true);counter('moon',ally);mode(8);guest(compact);
  blades(true);counter();counter();mode(8);guest(compact)
 }
}
// Follow the real host's warning geometry at every simulated height and side.
// Keep the radius checks above and exercise both early and expert victories.
for(hz of [30,60,120]){
 for(const n of [85,90]){
  const e=n===85?blades():eclipse();
  if(n===85)counter();
  assert(aiming().sparkIn>0);
  counter('early');
  assert(info().dashed&&!info().jewel);mode(8);
  finishOrbit(e);assert(!orbit.ready(),'premature low dash auto-awarded a blue diamond');
 }
 for(const from of [1,-1]){
  first(85);
  const z=aiming();assert(Math.abs(z.aimSide)===1);
  const v=ready();
  place(p,{x:v.x+from*v.aimSide*22,y:v.y},0,.21);frame();p.boost=0;
  assert.equal(info().bank,from*v.aimSide);assert.equal(info().cuts,+(from>0));
  const k=aiming();curve(k);const x=k.e.x,y=k.e.y;
  const l=until(q=>q.fraction>=.49);
  assert(Math.abs(l.lean)>.98&&Math.abs(l.e.x-x)>29&&l.e.y>y+20,'no one-wing banking');
  place(p,l,0,.2);frame();p.boost=0;
  const exposed=mode(8);
  assert.equal(exposed.cuts,+(from>0));assert.equal(exposed.bonus,from>0?14:10);
  assert.equal(exposed.e.x,x);assert.equal(exposed.e.y,y)
 }
 for(const route of ['moon','dash']){
  first(90);counter(route);
  const z=aiming();
  assert.equal(z.heat,route==='dash');assert.equal(z.glow,route==='moon');
  bad('trace',3);bad('combo',1);
  counter();const x=mode(8);
  assert.equal(x.combo,+(route==='moon'));
  assert.equal(x.bonus,route==='moon'?20:16)
 }
 // Freeze captured enemy rounds as well as the solar fan. Premature entry,
 // the dwell route, a missed rescue and rejection of malformed packets
 // should never let stale projectiles deal a second hit.
 const k=eclipse(),a=aiming();
 assert.equal(a.flock.length,11);bad('jewel',1);bad('ice0',-1);bad('ice0',800000);
 const b=ready();assert.equal(b.totality,1);
 const c=until(t=>t.sparkIn<.37);
 for(const key of ['x','y']){assert.equal(c[key],b[key]);assert.equal(c.moon[key],b.moon[key])}
 assert.deepEqual(c.flock,b.flock);assert(!c.spark);
 const u=until(t=>t.spark);assert(u.x!==c.x);
 place(p,u,0,.22);frame();p.boost=0;
 const v=until(t=>t.mode===4&&t.fraction>.6);
 assert(v.totality<.5&&v.jewel);
 assert(d(v.flock[3],v.e)<d(c.flock[3],c.e)*.68);
 mode(8);assert(!info().flock.length);finishOrbit(k);
 eclipse();dodge();const before=shots.length;
 mode(8);assert.equal(shots.length,before+6);assert(info().sosHits);
 assert(shots.slice(-6).every(b=>b.team==='enemy'&&b.life>0&&b.vy>0));
 base.shield=0;base.hp=3;
 const again=aiming();assert.equal(again.last,1);assert.equal(again.flock.length,15);
 assert(shots.slice(-6).every(b=>!b.life));assert(!again.repaired);
 counter('moon');mode(8);assert.equal(base.hp,3)
}
// Every branch and sampled roll must keep the visual target off the HUD
// and inside navigable space, even when the effect varies on the next pass.
hz=30;
for(const n of [85,90]){
 first(n);
 for(const method of n===85?['dash']:['dash','moon']){
  if(method==='moon')first(n);
  counter(method);aiming();
  const save=data(),keys=Object.keys(info()).slice(0,save.length);
  for(const arc of [0,1,2]){
   const packet=copy(save);packet[keys.indexOf('arc')]=arc;
   assert(bb.read(packet));const q=info();
   if(n===85)curve(q);
   const start=time;
   for(let i=0;i<=60;i++){
    time=q.start+(q.end-q.start)*i/60;const z=info();
    for(const v of [z,z.moon].filter(Boolean)){
     assert(navSafe(p,v.x,v.y)&&!thumbZone(v,24),'inaccessible target '+[n,arc,i,v.x,v.y])
    }
   }
   time=start
  }
  assert(bb.read(save))
 }
}
for(const compact of [false,true]){
 first(85,true);const w=aiming();let z=ready();place(ally,{x:z.x+21*w.aimSide,y:z.y},0,.22);frame();guest(compact);
 first(90,true);counter('moon',ally);aiming();guest(compact);
 first(90,true);counter('dash',ally);aiming();guest(compact);
 eclipse(true);ready();guest(compact);
 eclipse(true);counter('dash',ally);guest(compact)
}
console.log('PASS 85 true wing offset, crosscut and parry windows, 90 hot corona, lunar ignition, arrested volley, release, rescue and guest replay');
// Entering battle and a malformed sibling component can arrive together.
// Even a valid boss body must roll back when the whole frame is rejected.
for(const n of [85,90]){
 stage(n,true);aiming();const start=copy(orbit.snapshot());
 bb.init();const empty=copy(orbit.snapshot());
 for(const index of [3,6]){
  const incoming=copy(start);incoming[index]=null;
  assert(!orbit.read(incoming));assert.deepEqual(copy(orbit.snapshot()),empty);
  assert(!bb.active);assert(orbit.read(start));assert(bb.active);
  assert(orbit.read(empty));assert(!bb.active)
 }
}
console.log('PASS 85 blade sweeps and two wings, 90 eclipses, shield charge, repair, dash routes, rescue, failure, compact + raw co-op at 30/60/120 Hz');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
