// node tests/neonDuels270.cjs [campaign.html]
// Deterministic mechanic fixtures. These move pilots and prime HP explicitly.
// The chapter flight sweep separately exercises unmodified player controls.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const bb=neon.boss, info=bb.view, data=bb.snapshot;
const copy=v=>JSON.parse(JSON.stringify(v));
function position(v,x,y,alt=0,boost=0){Object.assign(v,{x,y,alt,inv:0,boost})}
function valid(drawFrame=false){
 const a=copy(data());
 assert(bb.read(a),'invalid own frame '+level+' '+JSON.stringify(a));
 assert.deepEqual(copy(data()),a);
 if(drawFrame){draw();assert.deepEqual(copy(data()),a)}
}
function invalid(index,value){
 const a=copy(data()),b=copy(a);b[index]=value;
 assert(!bb.read(b),'accepted invalid '+index+'='+value);assert.deepEqual(copy(data()),a)
}
function corrupt(field,value){
 const index=Object.keys(info()).slice(0,data().length).indexOf(field);
 assert(index>=0,'missing wire field '+field);invalid(index,value)
}
function transfer(){
 const a=copy(data()),before=neon.snapshot();
 const packet=copy(compactFrame(link,linkSnapshot()));
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert.equal(link.lastSnapshotSeq,packet.seq);assert.deepEqual(copy(data()),a);
 assert.deepEqual(copy(neon.snapshot()),copy(before));valid(true)
}
function stage(n,host=false,locked=false){
 level=n;state='play';coopMode=host;link=host?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999;kills=spawned=N-1;valid();
 if(!locked)missionObjects.forEach(o=>o.done=true);
 assert(spawn(468));position(p,468,279);
 if(host)position(ally,605,315,1);
 assert(info().e===foes[0]&&info().stage===1&&info().mode===1);
 valid();return foes[0]
}
function advance(hz){
 time+=1/hz;fieldTick(1/hz);valid()
}
function until(test,hz){
 for(let k=0;k<hz*14;k++){
  assert.equal(state,'play','premature result at '+level+'/'+time);
  const v=info();if(test(v))return v;
  advance(hz)
 }
 assert.fail('unreached '+test+' '+data())
}
const waitMode=(m,hz)=>until(z=>z.mode===m,hz);
const ready=hz=>until(z=>!z.readyIn,hz);
function core(e,reflected=false){
 bb.takeHit(e,{x:e.x,y:e.y,team:'player',vx:0,vy:-424,r:4,remote:!!link,reflected})
}
function shot(z=info(),team='player',offset=0,reflected=false){
 return bb.intercept({x:z.x+41,y:z.y+offset,r:4,life:.5,vx:452,vy:0,team,remote:!!link,reflected},z.x-44,z.y+offset)
}
function activate(){
 const z=info();assert(z.hits&&navSafe(p,z.x,z.y));
 assert(!shot(z,'enemy'));assert(!shot(z,'player',34));
 const n=z.hits;assert(shot(z,'player',0,true));
 assert.equal(info().hits,Math.max(n-2,0));
 if(n===3)assert(shot(z));
 assert(!shot(z));assert(info().live);valid()
}
function finishCore(e,hz){
 const h=e.hp;core(e,true);assert.equal(e.hp,h,'residual projectile skipped final opening');
 for(let k=0;k<3*hz&&state==='play';k++){
  advance(hz);core(e)
 }
 assert.equal(state,'win');assert.equal(kills,N);valid()
}
function pilotRace(e,hz,run=1){
 const z=waitMode(3,hz);assert.equal(z.round,run);
 assert(navSafe(p,z.x,z.y)&&navSafe(p,e.x,e.y));position(p,z.x,z.y);
 if(run===1)activate();else{p.boost=.17;advance(hz);p.boost=0}
 assert.equal(info().mode,4);
 assert.equal(bb.danger(p),Infinity);
 const x=z.lanes.find(l=>l!==z.x);
 assert(Number.isFinite(bb.danger({x:x+59,y:256})));assert.equal(bb.danger({x:x+60,y:256}),Infinity);
 waitMode(5,hz);assert(Math.abs(e.x-z.x)<.01);
 const hp=p.hp;until(a=>a.overtook,hz);assert.equal(p.hp,hp);assert(p.rapid>0)
}
function driver(hz,host){
 const e=stage(65,host,true);waitMode(2,hz);
 core(e,true);assert.equal(e.hp,e.maxHp);
 missionObjects.forEach(o=>o.done=true);pilotRace(e,hz);
 waitMode(8,hz);e.hp=e.maxHp/2+1;core(e,true);assert.equal(e.acePhase,2);
 pilotRace(e,hz);const x=info().x;
 e.hp=9;core(e,true);assert.equal(e.hp,9,'jumped last race');
 pilotRace(e,hz,2);assert.notEqual(x,info().x);
 const a=waitMode(8,hz);assert(a.flags===2&&a.chain===2);
 assert(a.turbo>1.4&&a.turbo<=1.45);
 assert.equal(neon.snapshot()[1],2);assert.equal(neon.snapshot()[2],1);
 core(e,true);assert.equal(e.hp,8);
 assert(info().last===1&&info().readyIn>0&&!shot());valid();
 core(e,true);assert.equal(e.hp,8);ready(hz);
 return e
}
function grid(e,hz){
 let prior;
 for(let n=1;n<=e.acePhase;n++){
  const z=until(a=>(a.mode===6||a.mode===7)&&a.round===n,hz);
  assert.equal(z.total,e.acePhase);
  if(prior){assert.notEqual(z.mode,prior.mode);assert.equal(z.side,-prior.side)}
  prior=z;position(p,z.x,z.y);
  if(z.stage===3){
   assert(z.grid===1&&Math.abs(z.gridY-z.y)>76);
   const safeX=z.mode===6?z.cx+135:z.cx;
   assert(Number.isFinite(bb.danger({x:safeX,y:z.gridY+28})));
   assert.equal(bb.danger({x:safeX,y:z.gridY+29}),Infinity);
   corrupt('grid',0);corrupt('y',235)
  }else assert(!z.grid);
  assert.equal(bb.danger(p),Infinity);
  assert(Number.isFinite(bb.danger({x:z.cx+(z.mode===6?121:123),y:z.cy})));
  assert.equal(bb.danger({x:z.cx+122,y:z.cy}),Infinity);
  activate();const hp=p.hp;
  until(a=>a.round!==n||a.mode===8,hz);
  assert.equal(hp,p.hp);assert.equal(info().flags,n)
 }
 assert(info().mode===8&&info().bonus>0)
}
function king(hz,host){
 const e=stage(70,host);
 grid(e,hz);e.hp=e.maxHp*2/3+1;core(e,true);
 assert.equal(e.acePhase,2);grid(e,hz);e.hp=e.maxHp/3+1;core(e,true);
 assert.equal(e.acePhase,3);grid(e,hz);
 assert.equal(neon.snapshot()[1],2);assert.equal(neon.snapshot()[2],1);
 e.hp=9;core(e,true);assert.equal(e.hp,8);
 const z=info();assert(z.mode===9&&z.last===1);
 assert(z.readyIn&&!shot());assert(navSafe(p,z.x,z.y)&&navSafe(p,z.tx,z.ty));
 position(p,z.x,z.y,0,.2);advance(hz);assert.equal(info().hits,z.hits);
 p.boost=0;core(e,true);assert.equal(e.hp,8);ready(hz);return e
}
// Use two identical lane runs. A decoy hit at the signal erases only
// the violet car, even if the gold gate is still waiting for a shot.
function phantom(hz,disarm){
 const e=stage(65,true);
 pilotRace(e,hz);waitMode(8,hz);e.hp=e.maxHp/2+1;core(e);
 const z=waitMode(3,hz);assert.equal(z.ghost,1);
 const fake={x:z.fakeX,y:z.fakeY};assert(navSafe(p,fake.x,fake.y));
 if(disarm===1){
  assert(!shot(fake,'enemy'));assert(!shot(fake,'player',31));assert(shot(fake));
  assert.equal(info().hits,z.hits);assert(!info().live);assert.equal(info().ghost,2)
 }
 activate();
 const hp=p.hp;position(p,z.x+56*Math.sign(z.fakeX-z.x),352);
 if(disarm!==1)assert(Number.isFinite(bb.danger(p)));
 if(disarm===2)assert(shot(fake));
 if(disarm)assert.equal(bb.danger(p),Infinity);
 else{
  assert.equal(bb.danger({x:z.x,y:p.y}),Infinity);
  corrupt('clipped',1);corrupt('reverse',1);corrupt('sprint',1)
 }
 const r=waitMode(5,hz);assert.equal(r.ghostX,r.fakeX);
 assert(!shot(fake));until(v=>v.raceY>=400,hz);
 assert.equal(p.hp,hp-+!disarm);assert.equal(info().clipped,+!disarm);
 if(disarm)assert(info().overtook);else assert(!info().overtook);
 transfer()
}
function turboAndBand(hz){
 const rider=stage(65);
 pilotRace(rider,hz);waitMode(8,hz);rider.hp=rider.maxHp/2+1;core(rider);
 pilotRace(rider,hz);pilotRace(rider,hz,2);
 const z=waitMode(8,hz),before=rider.hp;core(rider);
 assert.equal(before-rider.hp,z.bonus+2);
 until(a=>!a.turbo,hz);const hp=rider.hp;core(rider);
 assert.equal(hp-rider.hp,1);
 const lord=stage(70,true);
 for(let i=1;i<3;i++){
  grid(lord,hz);lord.hp=lord.maxHp*(3-i)/3+1;core(lord)
 }
 const band=until(a=>a.grid===1,hz);
 const x=band.mode===6?band.cx+153:band.cx;
 position(p,x,band.gridY);position(ally,x,band.gridY,1);
 const h=p.hp,ah=ally.hp;activate();until(a=>a.round===2,hz);
 assert.equal(p.hp,h-1);assert.equal(ally.hp,ah);assert.equal(info().clean,0);
 assert.notEqual(info().gridY,band.gridY);transfer()
}
function overtake(hz,host){
 driver(hz,host);const v=info();
 position(p,v.x,v.y);activate();
 const z=until(a=>a.sprint===1,hz);
 assert(z.passReady>0&&z.passLeft>1.36&&z.receiver===1);
 assert(navSafe(p,z.passX,z.passY));
 corrupt('flagAt',0);corrupt('receiver',0);corrupt('strikeX',61);
 const pilot=host?ally:p;position(pilot,z.passX,z.passY,0,.22);
 advance(hz);assert.equal(info().sprint,1);pilot.boost=0;
 until(a=>a.passReady===0,hz);
 position(pilot,z.passX,z.passY,1,.12);advance(hz);assert.equal(info().sprint,1);
 position(pilot,z.passX,z.passY,0,.18);advance(hz);
 assert.equal(info().sprint,2);assert.equal(info().receiver,host?2:1);
 for(let i=0;state==='play'&&i<2*hz;i++)advance(hz);
 assert.equal(state,'win');assert.equal(info().strikeX,z.passX);assert.equal(info().strikeY,z.passY);
 assert.equal(neon.snapshot()[5],1);valid()
}
function reverseRun(hz,host){
 const e=king(hz,host);base.hp=3;
 for(let run=0;run<2;run++){
  activate();const back=until(a=>a.reverse===1,hz);
  assert.equal(back.pulseX,back.tx);assert.equal(back.pulseY,back.ty);
  assert(!back.charged);corrupt('reverse',2);corrupt('receiver',2);
  const z=until(a=>a.arcT>=.49,hz);
  assert(Math.abs(z.pulseY-301)<1&&Math.abs(z.pulseX-468)<5&&z.charged);
  const pilot=host?ally:p;position(pilot,z.pulseX,z.pulseY,0,.15);advance(hz);
  const v=info();assert(v.fin===2&&v.power===0&&v.receiver===(host?2:1));
  assert.equal(v.repaired,1);assert.equal(base.hp,4);
  until(a=>a.power>.80,hz);core(e,true);assert.equal(e.hp,8);
  if(!run){
   waitMode(9,hz);ready(hz);pilot.boost=0;
   assert.equal(info().repaired,1);assert(!info().reverse)
  }else{
   until(a=>a.power===1,hz);core(e);
   assert.equal(state,'win');assert.equal(neon.snapshot()[5],1);valid()
  }
 }
}
for(const hz of [30,60,120]){
 turboAndBand(hz);
 for(const disarm of [0,1,2])phantom(hz,disarm);
 for(const host of [false,true]){overtake(hz,host);reverseRun(hz,host)}
 // An unlit lane damages each exposed pilot once. Going high avoids the
 // same car. An activated gate saves the entire team, not just its owner.
 for(const fly of [false,true]){
  stage(65,true);const z=waitMode(4,hz);assert(!z.live);
  position(p,z.x,z.y,+fly);position(ally,z.x,z.y,0,.13);
  const hp=p.hp,ahp=ally.hp;
  assert(Number.isFinite(bb.danger(p)));waitMode(8,hz);
  assert.equal(p.hp,hp-+!fly);assert.equal(ally.hp,ahp);
  const a=info();assert.equal(a.sosHits,1);assert.equal(a.sosX,z.x);
  corrupt('sosHits',2);
  const b=until(v=>v.sosT>=.56,hz);
  assert(b.sosY>a.sosY&&b.sosY<336&&Math.abs(b.sosX-base.x)<Math.abs(a.sosX-base.x));
  if(fly){
   assert(!shot({x:a.sosX,y:a.sosY}));assert(shot({x:b.sosX,y:b.sosY}));
   assert.equal(info().sos,0);assert.equal(info().bonus,4);assert.equal(base.hp,5);
   assert.equal(neon.snapshot()[1],0);assert.equal(neon.snapshot()[2],0);valid()
  }else{
   base.shield=0;const before=base.hp;
   until(v=>!v.sosHits,hz);assert.equal(base.hp,before-1);assert.equal(info().bonus,0)
  }
 }
 for(const host of [false,true]){
  const e=driver(hz,host),z=info();
  invalid(0,6);invalid(1,1);invalid(8,900);invalid(12,3);
  position(host?ally:p,z.x,z.y);if(host)position(p,468,316,1);
  activate();waitMode(8,hz);
  assert.equal(info().fin,2);finishCore(e,hz);assert.equal(neon.snapshot()[5],1);
  const k=king(hz,host);invalid(0,3);invalid(8,468);invalid(10,468);invalid(12,0);
  const q=info();position(p,q.x,q.y,0,.19);advance(hz);
  assert(info().live&&info().mode===9);assert.equal(p.dash,0);
  for(let j=0;j<Math.floor(.36*hz);j++)advance(hz);
  assert.equal(info().mode,9,'same dash caught both tower and spark');p.boost=0;
  const charging=until(a=>a.arcT>=.05,hz);
  assert(!charging.charged);position(p,charging.pulseX,charging.pulseY,0,.05);
  advance(hz);assert.equal(info().mode,9);p.boost=0;
  const spark=until(a=>a.arcT>=.49,hz);assert(spark.charged);
  assert(Math.abs(spark.pulseY-173)<1&&Math.abs(spark.pulseX-468)<5);
  position(p,spark.pulseX,spark.pulseY,1,.15);advance(hz);assert.equal(info().mode,9);
  position(host?ally:p,spark.pulseX,spark.pulseY,0,.2);advance(hz);
  assert(info().mode===8&&info().fin===2);finishCore(k,hz);assert.equal(neon.snapshot()[5],1)
 }
 // The safe route is always viable, even at one remaining base HP.
 const k=king(hz,false);base.hp=1;base.shield=0;activate();
 waitMode(8,hz);assert.equal(info().fin,1);assert.equal(base.hp,1);
 finishCore(k,hz);assert.equal(neon.snapshot()[5],0);
 const e=driver(hz,false);position(p,468,315,1);
 activate();waitMode(8,hz);assert.equal(info().fin,1);p.alt=0;
 until(a=>a.last===1,hz);assert.equal(e.hp,8,'missed opening healed the boss');
 ready(hz);activate();waitMode(8,hz);finishCore(e,hz);
 // Critical-case loss frames and invulnerable frames are still decodable.
 stage(70,true);const a=waitMode(6,hz);position(p,a.cx,a.cy,1);base.hp=1;base.shield=0;
 for(let i=0;state==='play'&&i<7*hz;i++)advance(hz);
 assert.equal(state,'lost');assert.equal(base.hp,0);valid();
 stage(70,false);waitMode(6,hz);position(p,468,243);base.shield=10;
 const hp=p.hp;waitMode(8,hz);until(v=>!v.sosHits,hz);assert.equal(base.hp,5);assert.equal(p.hp,hp-1);
 // Assist the base on a missed round. No medals for salvaging an attack.
 stage(70,true);base.hp=1;base.shield=0;
 const sos=waitMode(8,hz);assert.equal(sos.sosHits,2);
 const cell={x:sos.sosX,y:sos.sosY};assert(navSafe(p,cell.x,cell.y));
 assert(!shot(cell,'enemy'));assert(shot(cell));assert.equal(info().sosHits,1);
 position(p,cell.x,cell.y,1,.2);advance(hz);assert.equal(info().sosHits,1);
 until(v=>v.sos<.55,hz);
 position(ally,cell.x,cell.y,0,.14);advance(hz);
 assert.equal(info().bonus,4);assert(info().seconds>=2.13);assert.equal(base.hp,1);
 assert.equal(neon.snapshot()[1],0);assert.equal(neon.snapshot()[2],0);transfer();
 stage(65,true);until(z=>z.sosT>.47,hz);transfer();
 const ae=stage(70,false);waitMode(8,hz);
 ae.hp=ae.maxHp*2/3+1;core(ae);assert.equal(info().sos,0);
 until(v=>v.mode===6||v.mode===7,hz);assert.equal(ae.acePhase,2);assert.equal(base.hp,5);
 for(const n of [65,70]){
  // Either side can finish with one hit. A kill cancels the pending
  // rescue. Letting the marker expire instead publishes a valid loss.
  const final=n===65?driver:king;
  for(const host of [false,true])for(const attack of [false,true]){
   const foe=final(hz,host);position(p,468,324,1);base.hp=1;base.shield=0;
   const v=waitMode(8,hz);assert(v.sos&&v.last===2&&!v.fin);
   if(attack){
    foe.hp=1;until(a=>a.sosT>.35,hz);core(foe);
    assert.equal(state,'win');assert.equal(base.hp,1);assert.equal(neon.snapshot()[5],0)
   }else{
    for(let j=0;state==='play'&&j<4*hz;j++)advance(hz);
    assert.equal(state,'lost')
   }
   valid()
  }
  if(n===65){
   driver(hz,true);activate();waitMode(5,hz)
  }else{
   king(hz,true);activate();until(a=>a.arcT>=.36,hz)
  }
  const a=copy(data());
  for(const bad of [null,[],[1,2],a.map(()=>NaN),Array(a.length)]){
   assert(!bb.read(bad));assert.deepEqual(copy(data()),a)
  }
  invalid(0,10);invalid(0,-1);invalid(0,1.25);invalid(3,-1);invalid(8,Infinity);
  transfer()
 }
}
console.log('PASS 65 switches, flags, phantom, overtake, 70 double arc, grid, charge, thresholds, rescue, critical losses, co-op, sync and malformed frames at 30/60/120 Hz');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname)
