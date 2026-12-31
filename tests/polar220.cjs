// Local-only release checks. Usage: node tests/polar220.cjs campaign.html
const fs=require('node:fs'),chapter=fs.readFileSync(__dirname+'/chapter150.cjs','utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
function loadTactics(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999;time=7;
}
for(const mode of ['solo','ai','host'])for(let n=21;n<=30;n++){
 loadTactics(n,mode);
 assert(polar.active);assert.equal(waveCount(),attackPlan.length);
 for(let w=0;w<waveCount();w++){
  assert(orderAt(w));assert(attackPlan[w].length===3);
  for(let j=0;j<5;j++){
   spawned=w*5+j;kills=spawned;foes=[];
   assert(spawn());assert(foes[0].hp>0&&Number.isFinite(foes[0].x));
   assert.equal(!!foes[0].ace,bossStage()&&spawned===N)
  }
 }
 assert(!objectiveDone());
 for(const o of missionObjects){
  assert(!thumbZone(o,22),'thumb zone '+n+' '+o.i+' '+o.x+','+o.y);
  assert(navSafe(p,o.x,o.y),'obstructed '+n+' '+o.i);
  assert(o.opens<waveCount()-1);
  kills=o.opens*5-1;assert(!taskReady(o));
  kills++;assert(taskReady(o));o.done=true
 }
 assert.equal(objectiveDone(),n!==27);
 if(mode==='host'){
  const before=N;missionObjects[0].progress=.37;missionObjects[0].done=false;
  polar.hydrate([9,369,8,13,7,336,211]);ally.iceCD=11.3;
  const msg=JSON.parse(JSON.stringify(compactFrame(link,linkSnapshot())));
  link=mock('guest');link.connected=true;applyLinkSnapshot(link,msg);
  assert(link.started&&link.lastSnapshotSeq===msg.seq,'snapshot '+n);
  assert.equal(p.iceCD,11.3);assert.equal(N,before);assert.equal(level,n);
  assert.deepEqual(polar.snapshot(),[9,369,8,13,7,336,211]);assert.equal(missionObjects[0].progress,.37)
 }
}
console.log('PASS 30 schedules and objectives, 10 compact host/guest snapshots');
loadTactics(21);walls=[];p.x=410;p.y=iceLine();spawn(500);const e=foes[0];e.y=p.y;
p.boost=.1;shots.push({x:p.x+26,y:p.y,vx:-88,vy:0,team:'enemy',life:1,r:3,alt:0});
fieldTick(.016);assert(e.frozen>2&&shots[0].life===0&&shots[1].reflected);
const until=p.iceCD;time+=.1;fieldTick(.016);assert.equal(until,p.iceCD);
loadTactics(22);const west=missionObjects[0];Object.assign(p,{x:west.x,y:west.y});
advanceTasks(.8);assert(!west.done);advanceTasks(.8);assert(west.done);base.shield=0;
shots=[{x:base.x,y:base.y-64,vx:0,vy:180,team:'enemy',life:1,r:3,alt:0}];polar.tick();assert(base.shield>1);
loadTactics(23);for(const o of missionObjects.slice(0,2)){
 Object.assign(p,{x:o.x,y:o.y,alt:0});advanceTasks(.03);assert(!o.done);
 p.alt=1;advanceTasks(.03);assert(o.done);time+=1
}
assert(p.splitUntil>time);
loadTactics(24);const core=missionObjects[0];walls.push({x:core.x+60,y:core.y,k:'b',hp:2});const count=walls.length;
finishTask(core);assert(walls.length<count);
loadTactics(26);const pod=missionObjects[0];Object.assign(p,{x:pod.x,y:pod.y});advanceTasks(.02);assert(cargo===pod);
Object.assign(p,{x:base.x+60,y:base.y});advanceTasks(.02);assert(pod.done&&!cargo);
walls=[];spawn(base.x);foes[0].y=base.y-155;polar.tick();assert(shots.length);step(.016,false);assert(shots.some(b=>b.team==='player'));const armor=foes[0].hp;foes[0].frozen=1;for(let i=0;i<13;i++)step(1/30,false);assert(!foes.length||foes[0].hp<armor);
loadTactics(27);
for(const [k,y] of [[0,305],[15,177],[40,117],[55,72]]){
 kills=k;p.x=base.x;p.y=base.y-54;polar.train(4);assert.equal(base.y,y);
 assert.equal(escortArrived,k===55)
}
assert.equal(escortProgress,100);
loadTactics(28);finishTask(missionObjects[1]);assert(base.shield>=5&&secondary.shield>=5);
loadTactics(29);strike={x:missionObjects[0].x,y:missionObjects[0].y,at:time};tickStrike();
assert(missionObjects[0].done);finishTask(missionObjects[1]);assert(strikeNext===time+10);
for(const n of [25,30]){
 loadTactics(n);kills=spawned=N-1;spawn(468);const boss=foes[0];boss.introAt=0;assert(boss.ace&&lockedBoss());
 missionObjects.forEach(o=>o.done=true);assert(!lockedBoss());
 time+=1.4;polar.tick();assert(polar.snapshot()[0]>time);
 polar.pulse(p);assert.equal(polar.snapshot()[0],0);assert(boss.aceRecover>1);
 boss.aceRecover=0;time+=7;polar.tick();time+=2;polar.tick();
 assert.equal(shots.length,n===25?2:5);
 if(n===30){
  boss.hp=33;polar.phase(boss);assert(boss.ember);
  Object.assign(p,{alt:1,x:boss.ember.x,y:boss.ember.y});tickEmber(boss);assert(!boss.ember&&boss.aceRecover===2);
  boss.hp=15;polar.phase(boss);assert(boss.ember);time+=6.1;p.alt=0;tickEmber(boss);assert.equal(boss.hp,19);
  boss.hp=12;polar.phase(boss);assert(!boss.ember)
 }
}
// Train moved onto a low-altitude pilot in seed 65. Keep outward motion
// available in the host simulation and in predicted guest movement.
for(const hz of [30,60,120]){
 for(const side of [-1,1]){
  loadTactics(27);kills=spawned=55;base.y=117;
  Object.assign(p,{x:base.x+side*16,y:72});
  for(let i=0;i<hz&&!docked();i++)polar.train(1/hz);
  assert(docked()&&d(p,base)<p.r+base.r-3);
  const other={...p},stepX=side*164/hz;
  assert(!move(p,-stepX,0));guestShift(other,-stepX,0,walls,[base]);assert.equal(p.x,other.x);
  for(let i=0;i<hz/5;i++){
   assert(move(p,stepX,0));guestShift(other,stepX,0,walls,[base]);assert.equal(p.x,other.x)
  }
  assert(groundSafe(p.x,p.y));assert(blocksHull(p,base.x+side*16,72,base));
 }
}
console.log('PASS moving train escape and normal hull collision for both directions, host and guest at 30, 60, 120 Hz');
// Arrival is irrevocable. Optional towing rewards never block the final clear.
for(const mode of ['solo','ai','host']){
 loadTactics(27,mode);base.hp=1;kills=55;spawned=55;p.energy=8;
 base.y=73;p.x=base.x-55;p.y=base.y;polar.train(.1);assert(docked()&&objectiveDone());
 assert(!missionObjects.some(x=>x.done));
 base.shield=0;time+=22;const before=p.energy;
 baseHit('enemy');baseHit('player');repair();hud();assert.equal(base.hp,1);
 assert.equal(p.energy,before);assert($('repair').disabled);assert.equal(state,'play');
 assert(!objectiveLabel().includes('护送'));assert(polar.hint().includes('清场'));
 assert(spawn(144));const e=foes[0];e.special='M';e.lock={x:base.x,y:base.y,at:time,angle:0};
 resolveThreat(e);assert.equal(base.hp,1);
 if(link){
  const packet=JSON.parse(JSON.stringify(compactFrame(link,linkSnapshot())));
  link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);assert(docked());assert.equal(base.hp,1)
 }
}
loadTactics(27);assert(!docked());baseHit('enemy');assert.equal(base.hp,4);assert(!objectiveDone());
for(const hz of [30,60,120]){
 loadTactics(30);assert.equal(N,55);missionObjects.forEach(o=>o.done=true);
 spawned=kills=N-1;spawn(468);const e=foes[0];e.x=468;e.y=108;e.iceStage=2;e.introAt=0;
 p.x=295;p.y=215;assert(polar.startTurn(e,1));
 const [x,y,ex,ey,cx,cy,go,end]=e.fold;
 assert(navSafe(e,ex,ey)&&navSafe(p,cx,cy)&&!thumbZone({x:cx,y:cy},33));
 assert(clearShot({x:cx,y:cy},{x:ex,y:ey}));
 p.x=cx;p.y=cy;const bank=score;
 for(let i=0;i<5*hz&&e.fold;i++){time+=1/hz;polar.tick()}
 assert.equal(score,bank+300);assert.equal(e.aceRecover,2.65);assert.equal(p.hp,4);
 time=e.followAt+.01;polar.tick();assert.equal(e.fold[8],2);
 const r=e.fold;p.x=(r[0]+r[2])/2;p.y=(r[1]+r[3])/2;
 for(let i=0;i<5*hz&&e.fold;i++){time+=1/hz;polar.tick()}
 assert.equal(p.hp,3);assert.equal(e.aceRecover,1.1);assert(!e.fold);
 assert(polar.startTurn(e,2));const f=e.fold;p.x=(f[0]+f[2])/2;p.y=(f[1]+f[3])/2;p.alt=1;p.inv=0;
 for(let i=0;i<5*hz&&e.fold;i++){time+=1/hz;polar.tick()}
 assert.equal(p.hp,3);
}
loadTactics(30,'host');missionObjects.forEach(o=>o.done=true);
spawned=kills=N-1;spawn(468);foes[0].y=124;assert(polar.startTurn(foes[0],1));
const packet=JSON.parse(JSON.stringify(compactFrame(link,linkSnapshot()))),expected=[...foes[0].fold];
link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);assert.deepEqual(foes[0].fold,expected);
console.log('PASS arrival protection, repairs, attack warning / two-pass timing at 30, 60 and 120 Hz, low-altitude flank, evasion, host/guest state');


loadTactics(21);walls=[];spawn(380);p.x=388;p.y=200;foes[0].y=184;polar.pulse(p);time+=6;polar.pulse(p);assert(p.splitUntil>time);
loadTactics(22);missionObjects.forEach(o=>o.done=true);for(const v of targets())v.shield=0;polar.pulse(p);assert(targets().every(o=>o.shield>1));
loadTactics(24,'host');finishTask(missionObjects[0]);assert.equal(polar.encodeOps()[9].length,3);
const fireframe=JSON.parse(JSON.stringify(compactFrame(link,linkSnapshot()))),ops=polar.encodeOps();
link=mock('guest');link.connected=true;applyLinkSnapshot(link,fireframe);assert.deepEqual(polar.encodeOps(),ops);
loadTactics(26);missionObjects[0].pickupAt=time-2;finishTask(missionObjects[0]);assert.equal(polar.encodeOps()[2],1);
loadTactics(27);kills=spawned=15;assert(spawn(144));assert(foes[0].escortRaid);kill(foes[0],'player');assert(polar.snapshot()[3]>time);
loadTactics(28);base.hp=2;finishTask(missionObjects[0]);finishTask(missionObjects[1]);assert.equal(base.hp,3);
loadTactics(29);walls=[];spawn(650);foes[0].y=188;foes[0].hp=1;polar.lure({x:650,y:188});assert.equal(kills,1);
for(const hz of [30,60,120])for(const dodge of [true,false]){
 loadTactics(30);missionObjects.forEach(o=>o.done=true);kills=spawned=N-1;spawn(468);const frost=foes[0];frost.iceStage=1;frost.introAt=0;frost.hp=frost.maxHp*.55;frost.y=92;p.x=468;p.y=216;polar.crack(frost,1);p.alt=dodge?1:0;
 for(let j=0;j<hz*3&&polar.cracking;j++){time+=1/hz;polar.tick()}
 assert.equal(p.hp,dodge?4:3);assert(frost.aceRecover>1);
}
console.log('PASS chains, radar pulse, linked blasts and replication, rescue bonus, escort raid, repair, lure and fracture evasion');
for(const n of [1,20,31,100]){loadTactics(n);assert(!polar.active)}
console.log('PASS freeze, counter, relay, battery, ice blast, rescue, escort, twin shields, radar, two bosses and heart outcomes');
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
