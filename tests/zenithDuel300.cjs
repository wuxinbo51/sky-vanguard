// node tests/zenithDuel300.cjs campaign.html
// Boundary and packet fixtures. Positioning and HP changes here are for
// targeted state coverage. Full sorties use normal controls separately.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const bb=zenith.boss,info=bb.view,data=bb.snapshot,copy=v=>JSON.parse(JSON.stringify(v));
function place(v,o,alt=0,boost=0){Object.assign(v,{x:o.x,y:o.y,alt,inv:0,boost})}
function valid(paint=false){
 const before=copy(data());
 assert(bb.read(before),'invalid own packet '+JSON.stringify(before));
 assert.deepEqual(copy(data()),before);
 const wire=before.map(x=>Math.round(x*100)/100);
 assert(bb.read(wire),'wire '+JSON.stringify(wire));
 assert(bb.read(before));assert.deepEqual(copy(data()),before);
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
 const a=copy(data()),before=zenith.snapshot();
 const pkt=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,pkt);
 assert.equal(link.lastSnapshotSeq,pkt.seq);assert.deepEqual(copy(data()),a);
 assert.deepEqual(copy(zenith.snapshot()),copy(before));valid(true)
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
const aiming=()=>mode(level===95?3:5);
const ready=()=>until(z=>!z.readyIn);
function core(e,reflected=false){
 bb.takeHit(e,{x:e.x,y:e.y,team:'player',vx:0,vy:-465,r:4,remote:!!link,reflected});valid()
}
function shoot(z=info(),team='player',offset=0,reflected=false){
 return bb.intercept({x:z.x+42,y:z.y+offset,r:4,life:.5,vx:461,vy:0,team,remote:!!link,reflected},z.x-45,z.y+offset)
}
const airborne=()=>{place(p,{x:466,y:309},1);if(link)place(ally,{x:619,y:312},1)};
function geometry(){
 const z=info(),{a,b}=z;
 for(const o of (z.mode===3?[a,b,z.tip,z.guardian]:[z.sword,z.crown,z.fork,z.comet]).filter(Boolean)){
  assert(navSafe(p,o.x,o.y)&&!thumbZone(o,25),'obstructed '+JSON.stringify(o))
 }
 assert.equal(bb.danger(a),z.seconds);assert.equal(bb.danger(b),z.seconds);
 const r=d(a,b),point=n=>({x:(a.x+b.x)/2+n*(a.y-b.y)/r,y:(a.y+b.y)/2+n*(b.x-a.x)/r});
 assert.equal(bb.danger(point(31.99)),z.seconds);assert.equal(bb.danger(point(32.01)),Infinity);
 if(z.mode===3){
  for(const k of ['x','y'])assert(Math.abs(z.tip[k]-a[k]-(b[k]-a[k])*z.progress)<.001)
 }else{
  assert.equal(z.a.x,z.e.x);assert.equal(z.a.y,z.e.y);
  assert.equal(z.b.x,base.x);assert.equal(z.b.y,base.y);
  assert.equal(z.sword.r,36);assert.equal(z.crown.r,39);
  const target=z.held?z.comet||z.fork||z.crown:z.sword;
  assert.equal(z.x,target.x);assert.equal(z.y,target.y);
  assert(d(z.crown,z.sword)>48)
 }
}
function prime(v=p){
 const z=aiming();assert(z.readyIn>0);geometry();assert(!shoot());
 place(v,z,0,.2);frame();assert(!info().live&&!info().held,'early dash');
 airborne();const w=ready();geometry();
 const r=level===95?42:36;
 // Advance the clock before sampling the moving hitbox.
 for(const edge of [.15,-.15]){
  time+=1/hz;const q=info();place(v,{x:q.x+r+edge,y:q.y},0,.22);fieldTick(1/hz);valid();
  assert.equal(!!(info().held||info().live),edge<0)
 }
 if(level===100){
  assert.equal(info().held,v===p?1:2);assert(!shoot());geometry();
  assert(!v.dash);v.boost=0
 }
}
function discharge(){
 const a=info();
 assert.equal(a.hits,3);assert(!a.readyIn);assert(!shoot(a,'enemy'));assert(!shoot(a,'player',31));
 assert(shoot(a,'player',0,true));assert.equal(info().hits,1);
 assert(info().progress<a.progress,'shots push back the lance');assert.equal(info().seconds,a.seconds);
 geometry();assert(shoot());assert(!shoot());valid();
 assert.equal(info().mode,4);assert(info().live&&!info().dashed)
}
function counter(method='dash',v=p){
 const a=aiming();assert(a.readyIn>0&&!shoot());geometry();
 airborne();let q=ready();
 if(level===95){
  if(q.guardian){
   const g=q.guardian;assert.equal(g.hits,q.brace?1:2);
   if(method==='shot'){
    assert(shoot(g));
    if(!q.brace){assert.equal(info().guardian.hits,1);assert(shoot())}
   }else{
    place(v,g,0,.21);frame();v.boost=0
   }
   assert.equal(info().hits,3);assert(!info().guardian&&info().readyIn>0);assert(!v.dash);
   q=ready();geometry()
  }
  if(method==='shot'){discharge();return}
  if(method==='crack'){
   assert(shoot(q,'player',0,true));q=info();assert.equal(q.hits,1);
  }
 }else{
  assert(!shoot());
  v.dash=2.7;place(v,q.sword);frame();
  assert.equal(info().held,v===p?1:2);assert(!v.dash);assert(!info().cover);geometry();
  q=info();
  if(q.fork){
   place(v,q.fork);frame();assert(info().forked&&!info().fork);q=info();geometry()
  }
  if(q.comet){
   const m=q.comet;assert.equal(m.hits,3);assert(d(m,bb.meteor(0))<.1);
   if(method==='carry'){
    assert(shoot(m));assert.equal(info().comet.hits,2);assert(shoot(info(),'player',0,true));
   }else{
    place(v,m,0,.21);frame();v.boost=0
   }
   assert(!info().comet&&!v.dash&&!info().burn);q=info();geometry()
  }
  if(method==='carry'){
   const t=time;
   do{place(v,info().crown);frame()}while(info().mode===5&&time-t<.7);
   assert(time-t>=.42-1/hz-1e-6&&time-t<=.42+1/hz+.0001);
   assert(info().live&&!info().dashed);return
  }
 }
 if(method==='jewel'){assert(q.last===1&&q.sparkIn>0);q=until(z=>z.spark);assert.equal(q.sparkIn,0)}
 if(method==='pair')place(v===p?ally:p,q.crown);
 place(v,q,0,.21);frame();
 assert.equal(info().mode,4);assert(info().live&&info().dashed);
 assert.equal(info().receiver,v===p?1:2);assert.equal(bb.danger(v),Infinity);
 v.boost=0
}
function first(n,host=false){
 const e=stage(n,host,true);mode(2);
 core(e,true);assert.equal(e.hp,e.maxHp);missionObjects.forEach(o=>o.done=true);
 const z=aiming();assert(z.e.y>=88&&navSafe(p,z.e.x,z.e.y));
 bad('armed',0);bad('mode',n===95?5:3);bad('hits',n===95?0:3);
 bad('last',2);bad('mode',8);bad('strikeX',12);bad('sosHits',1);bad('side',0);
 bad('live',1);bad('bonus',-1);bad('round',0);bad('turn',Infinity);
 bad('stop',.1);bad('cover',.2);bad('held',3);bad('halo',1);bad('jewel',1);
 counter(n===95?'shot':'carry');mode(8);
 const hp=e.maxHp*(n===95?.5:2/3);e.hp=hp+1;core(e,true);
 if(n===100){
  assert.equal(e.hp,hp+1,'the second wing must hold the phase gate');
  assert.equal(info().wings,1);assert.equal(e.acePhase,1);assert(info().blocked);
  airborne();aiming();const fan=shots.filter(b=>b.feather&&b.life>0);
  assert.equal(fan.length,1);assert(fan[0].vx>0,'left wing was destroyed');
  counter();mode(8);assert.equal(info().wings,2);core(e,true)
 }
 assert.equal(e.hp,hp);assert.equal(e.acePhase,2);return e
}
function penultimate(n,host=false){
 const e=first(n,host);
 if(n===100){
  counter(host?'pair':'dash',host?ally:p);const z=mode(8);
  assert.equal(z.support,host?1:0);assert.equal(z.bonus,host?23:18);
  assert.equal(z.wings,3);assert(z.forked);e.hp=e.maxHp/3+1;core(e,true);
  assert.equal(e.hp,e.maxHp/3+1);assert.equal(e.acePhase,2);
  counter();mode(8);assert.equal(info().wings,4);core(e,true);
  assert.equal(e.hp,e.maxHp/3);assert.equal(e.acePhase,3)
 }
 return e
}
function penultimateMoves(){
 if(level===95)counter('shot');
 counter(level===95?'dash':'carry');
 const z=aiming();assert.equal(z.round,z.total)
}
function terminal(n,host=false,firstSword=false){
 const e=penultimate(n,host);
 const v=aiming();assert.equal(v.total,2);const side=v.side;
 counter(n===95?'crack':'dash',host?ally:p);
 const z=aiming();assert.equal(z.side,-side);assert.equal(z.round,2);assert.equal(z.chain,1);
 e.hp=11;core(e,true);assert.equal(e.hp,11);
 counter('dash');const a=mode(8);
 assert.equal(a.flags,2);assert.equal(a.chain,2);
 assert.equal(a.brace,n===95?1:0);
 assert(zenith.achieved()&&zenith.exReady());core(e,true);
 assert.equal(e.hp,10);assert.equal(info().last,1);assert.equal(info().total,n===95?3:2);
 if(n===100)assert.equal(info().wings,6);
 if(firstSword)return e;
 penultimateMoves();
 assert(!shoot());core(e,true);assert.equal(e.hp,10);
 return e
}
function win(e){
 if(info().fin===2){
  const hp=e.hp;core(e,true);assert.equal(e.hp,hp,'early projectile skipped windup');
  if(level===100){
   const start=info().start;
   for(let i=1;i<5;i++){
    until(()=>time-start>=i*.31);core(e)
   }
   assert.equal(info().charge,5);assert(info().power>.8&&info().power<1);
   until(z=>z.power===1);assert(time-start<2.1,'ten stars should charge faster with direct hits')
  }else until(z=>z.power===1);
  bb.takeHit(e,{team:'ally',x:e.x,y:e.y,vx:0,vy:-300,remote:false});
  assert.equal(e.hp,hp,'AI partner stole a charged final strike');core(e)
 }else for(let k=0;k<4*hz&&state==='play';k++){frame();core(e)}
 assert.equal(state,'win');assert.equal(kills,N);valid();
 assert.equal(info().mode,0);assert(info().strikeX&&info().strikeY)
}
function loseCounter(n){
 const e=stage(n);aiming();airborne();
 const z=mode(8);assert(z.sosHits===3&&!z.chain&&!z.bonus);
 core(e,true);assert.equal(e.hp,e.maxHp);return e
}
function weapon(host=false){
 const e=stage(100,host);counter();mode(8);place(p,{x:402,y:259});
 const z=until(u=>u.hunt?.active);assert.equal(z.hunt.hits,2);
 assert.equal(z.wings,1);assert.equal(z.mode,8);assert(z.hunt.x>e.x);
 assert.equal(z.hunt.y,z.hunt.a.y);assert.equal(z.hunt.left,bb.pursuit(p));
 bad('sight',4);bad('sight',0);bad('lensHp',0);bad('lensHp',3);bad('lensX',15);bad('markY',H+1);
 bad('sightAt',z.end+1);bad('ward',1);valid(true);
 return z
}
function laserTests(){
 const z=weapon(),q=z.hunt;
 const a={x:q.a.x,y:q.a.y},b={x:q.b.x,y:q.b.y},r=d(a,b);
 const at=n=>({x:(a.x+b.x)/2+n*(a.y-b.y)/r,y:(a.y+b.y)/2+n*(b.x-a.x)/r});
 assert.equal(bb.pursuit(at(26.99)),q.left);assert.equal(bb.pursuit(at(27.01)),Infinity);
 place(p,at(53));frame();assert.deepEqual(info().hunt.b,q.b,'retargeted a committed attack');
 place(p,q.b);const hp=p.hp,bhp=base.hp;
 until(u=>u.sight===2);assert.equal(p.hp,hp-1);assert.equal(base.hp,bhp);
 p.inv=0;frame();assert.equal(p.hp,hp-1,'laser applied twice');
 for(const key of ['turn','air','dash','shots']){
  const z=weapon(),a=z.hunt,hp=p.hp,bonus=z.bonus;
  if(key==='shots'){
   assert(!shoot(a,'enemy'));assert(!shoot(a,'player',23));
   assert(shoot(a));assert.equal(info().hunt.hits,1);assert(shoot(a));
   assert(info().hunt.deflected);assert.equal(info().bonus,bonus+5);
  }else if(key==='dash'){
   until(u=>u.hunt.left<.245);place(p,a.b,0,.1);frame();
   assert(info().hunt.deflected);assert.equal(info().bonus,bonus+5);
  }else{
   if(key==='turn')place(p,{x:609,y:269});else place(p,a.b,1);
   until(u=>u.sight===2);assert.equal(info().bonus,bonus)
  }
  assert.equal(p.hp,hp);assert.equal(bb.pursuit(a.b),Infinity);valid(true)
 }
 for(const compact of [true,false]){
  weapon(true);guest(compact);assert(info().hunt.active);
  const q=weapon(true).hunt;assert(shoot(q,'player',0,true));
  guest(compact);assert(info().hunt.deflected)
 }
 first(95);const aim=until(u=>u.hunt?.active);
 assert.equal(aim.hunt.hits,1);assert.equal(aim.hunt.r,22);
 assert(shoot(aim.hunt));assert(info().hunt.deflected);
 counter('crack');const shield=aiming();assert.equal(shield.shield,1);
 counter('shot');mode(8);valid(true)
}
function crownEyes(){
 // Each eye has its own warning. Resolve both attacks before any sword
 // contact is possible, even if the pilot stays inside the marked lane.
 for(const action of ['shot','dash','dodge','hit']){
  const e=terminal(100,false,true);
  for(const round of [1,2]){
   const start=aiming(),hp=p.hp,town=base.hp;
   assert.equal(start.round,round);assert(!start.hunt);
   place(p,{x:398,y:268});p.dash=2;
   const z=until(u=>u.hunt?.active),h=z.hunt;
   assert.equal(z.last,1);assert.equal(z.ward,round-1);
   assert.equal(h.hits,round+1);assert(bb.hint().includes('×'+h.hits));
   assert(h.left>=1.18&&h.left+1/hz<z.readyIn);
   assert.equal(bb.pursuit(p),h.left);
   bad('lensHp',round+2);bad('lensHp',0);bad('sight',2);bad('sight',3);
   bad('ward',2-round);bad('sightAt',z.start-.01);bad('markX',W+1);
   assert(!shoot(h,'enemy'));assert(!shoot(h,'player',23));
   assert(!bb.intercept({x:h.x+42,y:h.y,r:4,life:.5,team:'player',alt:1},h.x-45,h.y));
   if(action==='shot'){
    assert(shoot(h,'player',0,true));assert.equal(info().lensHp,round-1);
    if(round===2){assert(info().hunt.active);assert(shoot(h))}
   }else{
    until(u=>u.hunt.left<=.25);assert(bb.hint().includes('冲刺反射'));
    assert.equal(p.hp,hp);assert.equal(info().lensHp,round+1);
    if(action==='dash'){place(p,h.b,0,.16);frame();p.boost=0}
    else{
     if(action==='dodge')place(p,{x:605,y:286});
     until(u=>u.sight===2)
    }
   }
   const deflected=action==='shot'||action==='dash';
   assert.equal(info().hunt.deflected,deflected);if(deflected)assert.equal(p.dash,0);
   assert(!shoot(h));assert.equal(bb.pursuit(h.b),Infinity);bad('lensHp',1);
   assert(info().readyIn>0);assert(!info().bonus&&!info().held&&!info().jewel);
   core(e,true);assert.equal(e.hp,10);assert.equal(info().chain,round-1);
   p.inv=0;until(u=>time>=z.sightAt+1.19);
   assert.equal(p.hp,hp-Number(action==='hit'));assert.equal(base.hp,town);
   counter(round===1?'carry':'jewel')
  }
  mode(8);win(e);assert(zenith.ready())
 }
 for(const compact of [true,false])for(const first of [true,false]){
  terminal(100,true,first);
  const h=until(u=>u.hunt?.active).hunt;assert.equal(h.hits,first?2:3);
  guest(compact);assert.deepEqual(info().hunt.b,h.b)
 }
}
for(hz of [30,60,120]){
 laserTests();crownEyes();
 for(const n of [95,100]){
  for(const host of [false,true]){
   const e=terminal(n,host);
   counter('jewel',host?ally:p);
   const z=mode(8);assert.equal(z.fin,2);assert.equal(z.bonus,9);assert.equal(z.power,0);
   win(e);assert(zenith.ready());assert.equal(zenith.snapshot()[5],1)
  }
  const final=terminal(n);const turn=info().turn;
  airborne();const retry=mode(8);
  assert.equal(retry.sosHits,3);core(final);assert.equal(final.hp,10);
  place(p,{x:retry.sosX,y:retry.sosY},0,.22);frame();
  if(n===95){
   assert(info().grace);assert.equal(info().chain,2);win(final);assert(!zenith.ready());
  }else{
   assert.equal(info().turn,turn+1);assert.equal(info().last,1);
   assert.equal(final.aceRecover,0);core(final,true);assert.equal(final.hp,10);
   assert.equal(info().ward,1);assert.equal(info().round,2);assert.equal(info().chain,1);
   counter('jewel');mode(8);win(final);assert(zenith.ready());
  }
  const e=terminal(n);
  counter(n===95?'shot':'carry');const a=mode(8);assert.equal(a.fin,n===95?1:2);
  win(e);assert(!zenith.ready(),'safe counter counted as a blue gem');
  const r=terminal(n);counter();mode(8);win(r);assert(!zenith.ready(),'early dash earned a blue gem');
  loseCounter(n);const z=info();const hp=base.hp;
  assert(shoot({x:z.sosX,y:z.sosY},'player',0,true));assert.equal(info().sosHits,1);
  assert(shoot({x:z.sosX,y:z.sosY}));assert(!info().sosHits&&info().bonus===5);
  assert.equal(base.hp,hp);assert(!zenith.achieved());valid();
  loseCounter(n);base.hp=2;base.shield=0;
  until(q=>!q.sosHits);assert.equal(base.hp,1);assert.equal(info().mode,1);
  loseCounter(n);base.hp=1;base.shield=0;
  for(let i=0;i<3*hz&&state==='play';i++)frame();
  assert.equal(state,'lost');assert.equal(base.hp,0);valid();
  stage(n);prime();stage(n,true);prime(ally);
  first(n);airborne();aiming();
  const feathers=shots.filter(b=>b.feather&&b.life>0);
  assert.equal(feathers.length,2);
  for(const b of feathers){
   assert.equal(b.team,'enemy');assert(!b.heavy);assert(!b.bounce);
   assert(!segmentHit(b.x,b.y,b.x+b.vx*b.life,b.y+b.vy*b.life,base,b.r+base.r+16));
  }
  counter();assert(feathers.every(b=>b.life===0),'a successful counter should clear the active side volley');
  first(n);place(p,{x:468+(info().turn%2?1:-1)*(n===100?42:51),y:95});aiming();
  assert.equal(shots.filter(b=>b.feather&&b.life>0).length,0,'spawned a volley at a nearby pilot');

  stage(n);const w=aiming();const armor=p.hp;
  place(p,{x:(w.a.x+w.b.x)/2,y:(w.a.y+w.b.y)/2});mode(4);assert.equal(p.hp,armor-1);assert(!info().live);
  penultimate(n);
  counter();aiming();airborne();
  const rescue=mode(8);assert.equal(rescue.sosHits,3);assert.equal(rescue.chain,1);
  place(p,{x:rescue.sosX,y:rescue.sosY},0,.18);frame();
  assert.equal(info().sosHits,0);assert.equal(info().bonus,5);assert(!zenith.exReady())
 }
 // Two missed lances consume one durability. Letting the subsequent
 // rescue expire must not double-charge the same wave.
 first(95);aiming();airborne();const town=base.hp;
 mode(4);assert.equal(info().heat,1);assert.equal(base.hp,town);
 aiming();mode(8);assert(info().burn);assert.equal(info().heat,0);assert.equal(base.hp,town-1);
 until(z=>!z.sosHits);assert.equal(base.hp,town-1);
 // The pilot can keep flying after a missed comet. Shielding and loss
 // still go through the original base rules, including at its last HP.
 for(const hp of [3,1]){
  penultimate(100);aiming();airborne();base.hp=hp;base.shield=0;
  ready();place(p,info().sword);frame();
  assert(info().comet);bad('rock',4);bad('wings',3);bad('forked',1);bad('cover',.1);
  do{
   const z=info(),m=bb.meteor(z.comet.t);
   assert(d(m,z.comet)<.001);assert.equal(z.comet.hits,3);
   frame()
  }while(info().comet&&state==='play');
  assert.equal(base.hp,hp-1);assert(info().burn);valid();
  if(hp===1){assert.equal(state,'lost');continue}
  assert.equal(state,'play');assert.equal(info().held,1);
  place(p,info().crown,0,.2);frame();assert(info().live)
 }
 stage(100,true);prime();place(p,info().crown);until(z=>z.cover>.25);
 assert.equal(info().held,1);
 place(p,info().sword);frame();assert(!info().cover);assert(info().held);
 place(ally,info().sword);place(p,info().crown,1);frame();
 assert.equal(info().held,2);assert(!info().cover);
 airborne();frame();assert(!info().cover&&!info().held);
 // At 120 Hz a hold may be just under a full ring but rounded
 // to 1.00 on the wire. The host still owns its transition to a return.
 stage(100);prime();place(p,info().crown);
 const charged=copy(data()),idx=Object.keys(info()).indexOf('cover');
 charged[idx]=.997;assert(bb.read(charged));valid();frame();assert(info().live);
 const k=terminal(100);base.hp=2;
 counter('carry');mode(8);assert.equal(base.hp,3);
 const second=aiming();assert.equal(second.last,1);assert(second.halo);
 penultimateMoves();counter('carry');mode(8);assert.equal(base.hp,3);win(k);assert(!zenith.ready());
 for(const compact of [false,true]){
  for(const n of [95,100]){
   stage(n,true);aiming();guest(compact);
   stage(n,true);counter('dash',ally);guest(compact);
   first(n,true);aiming();if(n===95){counter();aiming()}guest(compact);
   if(n===100){penultimate(n,true);aiming();airborne();ready();place(ally,info().sword);frame();assert(info().comet);guest(compact)}
   stage(n,true);aiming();airborne();mode(8);guest(compact);
   terminal(n,true);guest(compact);
   terminal(n,true);counter('jewel',ally);mode(8);guest(compact)
  }
  stage(100,true);prime(ally);place(ally,info().crown);until(z=>z.cover>.2);guest(compact);
 }
}
for(const n of [95,100]){
 stage(n,true);aiming();const start=copy(zenith.snapshot());
 bb.init();const empty=copy(zenith.snapshot());
 for(const index of [3,6]){
  const incoming=copy(start);incoming[index]=null;
  assert(!zenith.read(incoming));assert.deepEqual(copy(zenith.snapshot()),empty);
  assert(!bb.active);assert(zenith.read(start));assert(bb.active);
  assert(zenith.read(empty));assert(!bb.active)
 }
}
console.log('PASS 95 lance recoil, lock, triple sequence, 100 six wings, split crown, meteors, sword handoff, repair, ten-star charge, both finales, contact edges, feathers, retry, rescue, failure, compact + raw co-op at 30/60/120 Hz');
console.log('PASS fixed pursuit lane, single strike, shot and dash parries, evade and altitude, lens packets, weakened shield and retained home sword');
console.log('PASS final 2/3-layer eyes, pre-sword timing, co-op warnings, reflected rounds, late dash, evasion, one hit, no collateral, invalid packets, gem after both swords');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
