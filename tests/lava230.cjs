// Chapter IV · functional fixtures only. node tests/lava230.cjs campaign.html
// The independent flight sweeps use no fixtures or simulated damage.
const fs=require('node:fs'),path=require('node:path');
const tests=fs.existsSync(path.join(__dirname,'chapter150.cjs'))?__dirname:path.resolve(__dirname,'../sky/tests');
const chapter=fs.readFileSync(path.join(tests,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const active233='vertical' in lavaAce;
const combos232='chasing' in lavaAce;
function enterLava(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999;time=7;
}
function startLava(n,mode='solo'){
 enterLava(n,mode);
 kills=spawned=N-1;missionObjects.forEach(o=>o.done=true);assert(spawn(468))
}
function placeLava(v,o,alt=0){Object.assign(v,{x:o.x,y:o.y,alt})}
function shipLava(o,duration=1){
 const before=base.hp;placeLava(p,o,1);advanceTasks(.02);assert(!cargo);
 p.alt=0;advanceTasks(.02);assert.strictEqual(cargo,o);assert(!o.done);
 time+=duration;placeLava(p,{x:base.x+60,y:base.y});advanceTasks(.02);
 assert(o.done&&!cargo);assert.equal(base.hp,Math.min(before+(duration<=(level===39?1.5:typeof lava.perfect==='function'?2.15:1.9)?1:0),5))
}
function currentLava(){
 p.alt=0;p.y=lava.line();p.dash=0;p.boost=0;dash();assert(p.boost>0);
 fieldTick(1/30);assert(p.iceCD>time&&p.rapid>0);p.boost=0
}
// Flood from the actual spawn along the production grid. A single unblocked
// target cell does not guarantee a pilot can approach from the start.
function chartLava(){
 const grid=navGrid(p),queue=[],seen=new Set();
 for(let i=0;i<grid.length;i++){
  const a=navPoint(i);
  if(grid[i]&&d(p,a)<42&&navLine(p,p,a)){queue.push(i);seen.add(i)}
 }
 for(let i=0;i<queue.length;i++){
  const j=queue[i],a=navPoint(j);
  for(const k of [j-1,j+1,j-NW,j+NW]){
   if(!grid[k]||seen.has(k))continue;
   const b=navPoint(k);if(d(a,b)>NS||!navLine(p,a,b))continue;
   queue.push(k);seen.add(k)
  }
 }
 const valid=queue.map(navPoint);
 for(const o of missionObjects){
  const where=level+' item '+o.i+' '+o.type+' '+o.x+','+o.y;
  assert(!thumbZone(o,22),'thumb '+where);
  assert(navSafe(p,o.x,o.y),'wall '+where);
  assert(valid.some(a=>o.type==='D'?d(o,a)<=177&&clearShot(a,o):d(o,a)<30),'route '+where)
 }
 for(const b of targets())assert(valid.some(a=>d(a,b)<REPAIR_RADIUS-8),'repair '+level)
}
{
 const routes=typeof lava.perfect==='function'?['DDD','RRRRRR','DD','SSS','CC','TTTTTT','DDDDRRDD','RRR','SDSDSD','DCD']:['DD','RRRR','DD','SSS','CC','TTTT','DDDD','RRR','SDSDSD','DCD'];
 const gates=typeof lava.perfect==='function'?[[0,4,9],[0,0,4,4,9,9],[1,6],[0,4,10],[0,8],[0,0,5,5,10,10],[0,0,5,5,8,8,11,11],[0,4,8],[0,0,4,4,10,10],[0,3,9]]:[[0,5],[0,0,6,6],[1,6],[0,4,8],[0,5],[0,0,6,6],[0,0,5,5],[0,4,8],[0,0,4,4,9,9],[0,3,6]];
 for(const mode of ['solo','ai','host'])for(let n=31;n<=40;n++){
  enterLava(n,mode);assert(lava.active&&!polar.active);assert(!lava.achieved());
  assert.equal(!!secondary,n===36);assert.equal(!!mod('e'),n===33||n===38);
  assert.equal(bossStage(),n===35||n===40);assert.equal(waveCount(),attackPlan.length);
  assert.equal(N,waveCount()*5);assert.equal(missionObjects.map(o=>o.type).join(''),routes[n-31]);
  assert.deepEqual(missionObjects.map(o=>o.opens),gates[n-31]);assert(!objectiveDone());
  if(mode!=='ai')chartLava();
  for(let w=0;w<waveCount();w++){
   assert(orderAt(w)&&!orderAt(w).includes('undefined'));assert.equal(orderAt(w),lava.order(w));
   assert.equal(attackPlan[w].length,3);assert(attackPlan[w].every(Number.isFinite));
   for(let i=0;i<5;i++){
    kills=spawned=w*5+i;foes=[];assert(spawn());const e=foes[0];
    assert(e.hp>0&&Number.isFinite(e.x+e.y));assert.equal(!!e.ace,bossStage()&&spawned===N)
   }
  }
  if(bossStage())assert(lockedBoss());
  for(const o of missionObjects){
   assert(o.opens<waveCount()-1);kills=o.opens*5-1;assert(!taskReady(o));
   kills++;assert(taskReady(o));assert(missionHint()&&!missionHint().includes('undefined'));
   if(mod('q'))assert.equal(missionObjects.filter(taskReady).length,1);
   o.done=true;assert(!taskReady(o))
  }
  assert.equal(objectiveDone(),n!==33&&n!==38);
  if(bossStage())assert(!lockedBoss())
 }
}
console.log('PASS 30 schedules, goal unlocks and orders, grid paths, spawns, boss shields and completion gates');

for(const hz of [30,60,120])for(const action of ['hit','away','alt','boost']){
 enterLava(31);const dt=1/hz;Object.assign(p,{x:466,y:121,inv:0,alt:0,boost:0});
 const hp=p.hp;time=5;fieldTick(dt);assert.equal(lava.snapshot().vents.length,0);
 time=7;fieldTick(dt);const first=lava.snapshot().vents[0];assert(first&&first.t>1.7&&d(first,p)<5);
 const until=time+first.t;
 while(time+dt<until-.0001){time+=dt;fieldTick(dt);assert.equal(p.hp,hp)}
 if(action==='away')p.x+=first.r+20;
 if(action==='alt')p.alt=1;
 if(action==='boost')dash();
 for(let i=0;i<4;i++){time+=dt;fieldTick(dt)}
 assert.equal(lava.snapshot().vents.length,0);assert.equal(p.hp,hp-(action==='hit'?1:0),action+' at '+hz)
}
enterLava(35);placeLava(p,missionObjects[0]);fieldTick(.02);
assert(lava.snapshot().vents.every(z=>d(z,p)>=65));
advanceTasks(.8);assert(!missionObjects[0].done);advanceTasks(.8);
assert(missionObjects[0].done&&p.rapid>0);assert.equal(lava.snapshot().vents.length,0);
enterLava(31);walls=[];p.x=402;p.y=lava.line();spawn(488);
{
 const e=foes[0];e.y=p.y;e.shield=2;e.lock={at:time+1};
 const bullet={x:p.x+10,y:p.y,team:'enemy',life:1};shots.push(bullet,{...bullet,heavy:true},{...bullet,team:'player'});
 currentLava();assert(e.frozen>1&&!e.lock&&!e.shield);assert.deepEqual(shots.map(b=>b.life),[0,1,1]);
 const end=p.iceCD;time+=.2;p.boost=.1;fieldTick(.02);assert.equal(p.iceCD,end);
 p.boost=0;time=end+.05;currentLava();assert(!lava.achieved());
 time=p.iceCD+.05;const old=score;currentLava();assert(lava.achieved());assert.equal(score-old,350);
 time=p.iceCD+.05;currentLava();assert.equal(score-old,350)
}
enterLava(31);p.alt=1;p.y=lava.line();fieldTick(.02);assert(p.coal&&!p.rapid);
p.y=90;fieldTick(.02);assert(p.coal);p.alt=0;fieldTick(.02);
assert(!p.coal&&p.rapid>0&&p.iceCD>time&&!lava.achieved());
console.log('PASS vent lead time and evasion at 30/60/120 Hz, tower safety, discharge, cooldown and airborne charge');

for(const n of [33,38]){
 enterLava(n);kills=N-10;placeLava(p,{x:base.x+58,y:base.y},1);
 const startY=base.y;advanceTasks(7);assert.equal(base.y,startY);
 p.alt=0;advanceTasks(7);assert(base.y>72&&base.y<startY&&!escortArrived);
 for(const o of missionObjects){
  const y=base.y;
  if(n===38){time+=6;currentLava();placeLava(p,o,1);advanceTasks(.02);assert(o.done)}
  else finishTask(o);
  placeLava(p,{x:100,y:76});advanceTasks(4);assert(base.y<y&&base.shield>0)
 }
 assert(escortArrived&&objectiveDone()&&lava.achieved());assert.equal(escortProgress,100);
 assert(docked());const before=base.hp;base.shield=0;baseHit('enemy');assert.equal(base.hp,before);
 enterLava(n);kills=0;placeLava(p,{x:base.x+58,y:base.y});advanceTasks(10);assert(!escortArrived&&base.y===394)
}
enterLava(34);base.hp=2;
for(const o of missionObjects){kills=o.opens*5;shipLava(o,o.i===0?1.2:1.1);assert.equal(lava.achieved(),o.i===2)}
enterLava(39);shipLava(missionObjects[0]);assert.equal(missionObjects[1].hp,2);
time+=10.2;fieldTick(.02);assert.equal(missionObjects[1].hp,6);fieldTick(.02);assert.equal(missionObjects[1].hp,6);
finishTask(missionObjects[1]);assert(!lava.achieved());
enterLava(39);
for(const i of [0,2]){
 kills=missionObjects[i].opens*5;shipLava(missionObjects[i]);
 const fuse=missionObjects[i+1];assert(taskReady(fuse)&&fuse.hp===2);finishTask(fuse);
 assert(p.twinUntil>time)
}
assert(lava.achieved());
for(const weak of [0,1]){
 enterLava(36);targets().forEach((b,i)=>{b.shield=0;b.hp=i===weak?2:4});
 for(const o of missionObjects){
  kills=o.opens*5;placeLava(p,o);advanceTasks(.02);assert(o.done);
  if(o.i===0){assert(targets()[weak].shield>=4);assert.equal(targets()[1-weak].shield,0)}
  if(o.i===1)assert(targets().every(b=>b.shield>=5));
  time+=1
 }
 assert(lava.achieved())
}
for(const n of [32,37]){
 enterLava(n);
 for(const o of missionObjects){
  kills=o.opens*5;
  if(n===32){placeLava(p,o);advanceTasks(.02);assert(!o.done);p.alt=1;advanceTasks(.02);assert(o.done)}
  else finishTask(o);
  time+=1
 }
 assert(lava.achieved());
 enterLava(n);finishTask(missionObjects[0]);time+=11;finishTask(missionObjects[1]);assert(!missionObjects[1].linked)
}
console.log('PASS both cart routes, shield after docking, delivery and armor timeout, twin towers, air relay and furnace chains');
for(const n of [33,38])for(const hz of [30,60,120])for(const side of [-1,1]){
 enterLava(n,'host');kills=spawned=N-10;base.y=117;
 for(const o of missionObjects)o.done=true;
 Object.assign(p,{x:base.x+side*16,y:72});const stepX=side*164/hz;
 for(let i=0;i<hz&&!docked();i++)lava.train(1/hz);
 assert(docked()&&d(p,base)<p.r+base.r-3);const remote={...p};
 assert(!move(p,-stepX,0));guestShift(remote,-stepX,0,walls,[base]);assert.equal(p.x,remote.x);
 for(let i=0;i<hz/5;i++){assert(move(p,stepX,0),'cart exit '+n+' '+side);guestShift(remote,stepX,0,walls,[base]);assert.equal(p.x,remote.x)}
 assert(groundSafe(p.x,p.y));assert(blocksHull(p,base.x+side*16,72,base))
}
console.log('PASS both cart hull escapes for host and guest at 30/60/120 Hz');

for(const wire of [false,true])for(let n=31;n<=40;n++){
 const boss=n===35||n===40;
 if(boss){startLava(n,'host');time+=2;lavaAce.tick(2);assert(lavaAce.blocking)}
 else{
  enterLava(n,'host');missionObjects[0].progress=.43;
  Object.assign(p,{x:468,y:115});fieldTick(.02);assert(lava.snapshot().vents.length);
  if(n===34||n===39){placeLava(ally,missionObjects[0]);advanceTasks(.02);assert(cargo&&cargo.wing)}
 }
 ally.coal=1;ally.iceCD=12.3;ally.alt=1;
 const json=v=>JSON.parse(JSON.stringify(v)),levelCount=N,box=cargo?.i;
 const expected=json(lava.snapshot()),goals=missionObjects.map(o=>[o.done,o.hp,o.progress]);
 const packet=json(wire?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq,'guest '+n);
 assert.equal(p.iceCD,12.3);assert.equal(p.coal,1);assert.equal(N,levelCount);assert.equal(level,n);
 assert.deepEqual(json(lava.snapshot()),expected,'chapter state '+n);
 assert.deepEqual(missionObjects.map(o=>[o.done,o.hp,o.progress]),goals);
 assert.equal(cargo?.i,box);if(cargo)assert(!cargo.wing);
 for(const patch of [{count:-1},{vents:[{}]},{vents:Array(4).fill({x:0,y:0,t:1,r:5})},{px:Infinity}]){
  lava.read({...expected,flash:500,...patch});assert.deepEqual(json(lava.snapshot()),expected)
 }
}
console.log('PASS full and compact guest state, cargo owner inversion, vents, charges, boss phases and invalid snapshots');

for(let n=31;n<=40;n++){
 enterLava(n);
 const [name,goal,tip]=lava.mark(n);assert(name&&goal>0&&tip);
 const before=score;
 for(let i=0;i<goal;i++){assert(!lava.achieved());lava.earn()}
 assert(lava.achieved());lava.earn();assert.equal(score-before,350);
 awardMedals(false);assert(!progress.medals[n]?.includes(name));
 awardMedals(true);awardMedals(true);
 assert.equal(progress.medals[n].filter(t=>t===name).length,1);
 debrief('pause');assert.equal($('rZone').dataset.feat,'lava');
 state='win';debrief('win');assert($('rZone').textContent.includes(name));
 if(n===31){
  assert(!$('rReplay').hidden);resultReadyAt=0;delete $('overlay').dataset.wrap;
  $('rReplay').onclick();assert.equal(level,n);assert.equal(state,'play');assert(!lava.achieved());assert.equal(kills,0)
 }
}
for(const n of [30,41]){
 enterLava(n);assert(!lava.active&&!lava.achieved()&&!lavaAce.blocking);assert(!lava.mark(n));
 assert.equal(polar.active,n===30);const sands=typeof dunes!=='undefined'&&dunes.active;
 assert.equal(N,n===30?55:sands?50:10);
 if(n===41){
  if(sands)assert.deepEqual(missionObjects.map(o=>o.opens),[0,4,8]);
  else assert(!missionObjects.some(o=>o.opens!==undefined))
 }
 const prev=score;lava.earn();assert.equal(score,prev);fieldTick(.02);assert.equal(lava.snapshot().vents.length,0)
}
console.log('PASS 10 distinct medals, no credit for defeat, replay reset and boundaries 30/41');
// Inject alongside startLava(). Advance the host clock while removing unrelated arena events.
{
 const begin=n=>{startLava(n);const e=foes.find(q=>q.ace);assert(e&&lavaAce.blocking);return e};
 const advance=seconds=>{time+=seconds;lavaAce.tick(seconds)};
 const mode=()=>lavaAce.snapshot()[0];
 const deadline=(extra=.001)=>advance(lavaAce.snapshot()[2]-time+extra);
 const paint=()=>{
  const a=JSON.parse(JSON.stringify(lavaAce.snapshot()));
  lavaAce.reset();assert(!lavaAce.blocking);lavaAce.read(a);
  lavaAce.below();lavaAce.above();assert.deepEqual(lavaAce.snapshot(),a,'render must be read only')
 };
 const hit=e=>assert(lavaAce.hit(e,{team:'player',x:e.x,y:e.y,vx:475,vy:0}));
 const position=e=>{p.x=e.x+106;p.y=e.y;p.alt=p.inv=p.boost=0};
 const rebirth=e=>{
  deadline();assert.equal(mode(),2);assert(lavaAce.pulse(p));
  assert(!lavaAce.pulse(p));assert.equal(mode(),5);paint();
  e.hp=e.maxHp*2/3+1;hit(e);assert.equal(e.acePhase,2);assert.equal(mode(),3);
  const before=e.hp;hit(e);assert.equal(e.hp,before,'rebirth absorbs ordinary shots');
  position(e);paint();assert(lavaAce.danger(p)>1.8);return before
 };
 let e=begin(35);
 assert.equal(mode(),0);deadline();assert.equal(mode(),1);paint();
 const hp=p.hp;p.inv=p.boost=p.alt=0;
 assert(lavaAce.danger(p)>1.5);
 e.frozen=1;advance(.7);assert(lavaAce.danger(p)>1.5);e.frozen=0;
 deadline(-.01);assert.equal(p.hp,hp,'no early hammer');advance(.02);
 assert.equal(p.hp,hp-1);
 if(combos232){assert.equal(mode(),7);paint();p.y-=99;deadline();assert.equal(p.hp,hp-1)}
 assert.equal(mode(),5);paint();
 advance(.5);assert.equal(p.hp,hp-1,'one strike only');
 deadline();deadline();assert.equal(mode(),2);paint();
 const count=shots.length;deadline();assert.equal(shots.length,count+3);
 e.hp=e.maxHp/2+1;hit(e);assert.equal(e.acePhase,2);
 if(combos232){assert.equal(mode(),active233?9:7);assert(lavaAce.pulse(p));deadline();deadline()}
 assert.equal(mode(),1);
 p.x+=116;p.inv=0;assert(Number.isFinite(lavaAce.danger(p)),'second hammer');
 p.alt=1;deadline();assert.equal(p.hp,hp-1);assert(e.aceRecover>2.5);
 e=begin(40);const prior=rebirth(e),regain=typeof lava.perfect==='function'?8:4;deadline(.55);paint();
 assert.equal(p.hp,armorMax(p)-1);advance(.16);assert.equal(p.hp,armorMax(p)-1);
 advance(2);assert.equal(e.hp,prior+regain);assert.equal(mode(),5);advance(.5);
 assert.equal(e.hp,prior+regain,'no repeated healing');
 e=begin(40);const shield=rebirth(e);p.alt=1;deadline(.54);p.alt=0;
 advance(2);assert.equal(e.hp,shield,'airborne player cancels repair');
 assert.equal(p.hp,armorMax(p));assert(e.aceRecover>2.5);
 e.hp=e.maxHp/3+1;hit(e);assert.equal(e.acePhase,3);assert.equal(mode(),3);
 assert(lavaAce.pulse(p));deadline();deadline();assert.equal(mode(),combos232?8:2);paint();
 assert(lavaAce.pulse(p));deadline();deadline();assert.equal(mode(),4);paint();
 assert(lavaAce.pulse(p));e.hp=1;hit(e);
 assert(!lavaAce.blocking&&!foes.includes(e));
 lavaAce.read([Infinity]);assert(!lavaAce.blocking);
 console.log('PASS Vanguard + Phoenix warnings, freeze, guards, air counter, rebirth, phase 3, finish and snapshot restore')
}
// Regression guard against stale skills and hazards from another chapter.
enterLava(15);city.pulse={raid:1};enterLava(31);assert(!city.pulse);
for(let n=31;n<=40;n++){
 enterLava(n);
 kills=spawned=30;waveWait=.001;step(1/30,false);
 assert(note.includes(orderAt(6))&&!note.includes('undefined'),'wave 7 '+n+' '+note)
}
for(const n of [35,40]){
 enterLava(n);spawned=kills=N-2;missionObjects.forEach(o=>o.done=true);spawn(144);
 spawnCD=0;incomingLane=468;step(1/30,false);
 assert(!lavaAce.blocking&&spawned===N-1,'boss must wait for last guard');
 kill(foes[0],'player');spawnCD=0;incomingLane=468;step(1/30,false);
 assert(lavaAce.blocking&&foes.length===1&&foes[0].ace)
}
for(const n of [34,39])for(const delay of [-.01,.01]){
 enterLava(n);base.hp=2;shipLava(missionObjects[0],lava.repairLimit()+delay);
 assert.equal(base.hp,delay<0?3:2);assert(lava.snapshot().cool>time)
}
{
 let i=0;
 for(let n=31;n<=40;n++){
  enterLava(n);const count=waveCount();
  for(let w=0;w<count;w++){
   const setup=()=>{enterLava(n,'host');kills=spawned=w*5;spawn(144);return lava.snapshot().flow};
   const flow=setup();if(!flow)continue;i++;
   const tower=flow.side?secondary:base;
   if(flow.lane){
    ally.x=468-flow.lane*180;ally.y=lava.line();ally.alt=1;fieldTick(.01);
    assert(!ally.coal&&lava.alarm);
   }
   Object.assign(ally,{alt:1,y:lava.line(),x:468+flow.lane*180});fieldTick(.01);assert(ally.coal&&lava.alarm);
   ally.alt=0;fieldTick(.01);assert(!lava.alarm&&tower.shield>0);
   setup();const b=flow.side?secondary:base;
   time=flow.at+.01;fieldTick(.01);fieldTick(.01);assert(!lava.alarm&&b.hp===4,'exactly one hit');
   setup();const json=v=>JSON.parse(JSON.stringify(v)),wire=json(compactFrame(link,linkSnapshot()));
   link=mock('guest');link.connected=true;applyLinkSnapshot(link,wire);
   assert.deepEqual(lava.snapshot().flow,flow,'sync '+n+'/'+w);draw()
  }
 }
 assert.equal(i,44);
 console.log('PASS 44 wave hazards, wrong-side evasion, guest charge, tower, single damage, spawn ordering and chapter cleanup')
}
enterLava(36,'host');kills=45;secondary.hp=3;traceBegin();
{
 const f=recording.frames[0];assert.equal(f.w,10);assert.equal(f.east[2],3);assert(Array.isArray(f.goals));
 for(const tag of ['lava_warning','lava_flow','lava_master','lava_quench','lava_breach'])assert(TRACE_NAMES[tag]);
 recording=null
}
console.log('PASS chapter replay, fourth-sector wave and second tower');

if(typeof lava.perfect==="function"){
{
 const advance=t=>{time+=t;lavaAce.tick(t)};
 const deadline=(offset=.001)=>advance(lavaAce.snapshot()[2]-time+offset);
 const json=v=>JSON.parse(JSON.stringify(v));
 function burn(n,mode='solo',other=false){
  startLava(n,mode);const v=other?ally:p;
  v.inv=v.alt=v.boost=0;v.x=463;v.y=297;
  lavaAce.scorch(v);assert.equal(lavaAce.snapshot()[other?18:17],1);
  lavaAce.scorch(v);deadline();assert(lavaAce.pulse(v));deadline();
  assert(lavaAce.sealing);assert.equal(lavaAce.snapshot()[19],other?2:1);
  assert(lavaAce.danger(v)>2.8);
  const saved=json(lava.snapshot());lavaAce.below();lavaAce.above();assert.deepEqual(json(lava.snapshot()),saved);
  return v
 }
 for(const n of [35,40]){
  for(const action of ['exit','alt','boost','late','miss']){
   const v=burn(n),hp=v.hp;deadline(-.09);assert.equal(hp,v.hp);
   if(action==='exit')v.x=170;
   if(action==='alt'||action==='boost')v[action]=1;
   if(action==='late')assert(lavaAce.pulse(v));
   advance(.1);
   if(action==='miss'){
    assert.equal(v.hp,combos232?hp-2:0);
    if(combos232)assert.equal(state,'play');else assert.notEqual(state,'play');
    continue
   }
   assert.equal(hp,v.hp);assert.equal(lavaAce.snapshot()[17],0);
   assert.equal(lavaAce.snapshot()[0],5);assert.equal(lava.snapshot().proof[0],action==='exit'?0:1)
  }
  burn(n,'host',true);deadline(-.33);assert(lavaAce.pulse(p));assert(ally.hp>0);
  assert.equal(lavaAce.snapshot()[18],0);assert(!lavaAce.sealing);
  burn(n,'host');if(combos232)p.hp=2;deadline();assert.equal(p.hp,0);assert(p.respawn>0&&ally.hp>0&&state==='play');
  burn(n,'host',true);const packet=json(compactFrame(link,linkSnapshot()));
  link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
  assert(lavaAce.sealing&&Number.isFinite(lavaAce.danger(p))&&lavaAce.danger(ally)===Infinity);
  assert(lavaAce.hint().includes('出圈'));draw()
 }
 console.log('PASS double mark timing, flight, dash, escape, charge, teammate save, respawn and guest inversion');
 for(const hz of [30,60,120])for(const wave of [7,9,12])for(const action of ['hit','boost','alt']){
  enterLava(37);kills=spawned=wave*5;spawn(144);
  const h=lava.snapshot().cut;assert(h&&h.at-time>=1.89);
  assert.equal(h.dir,wave===9?-1:1);
  Object.assign(p,{x:467,y:338,inv:0,boost:0,alt:0,flight:.94});
  if(action!=='hit')p[action]=1;
  const hp=p.hp;for(let i=0;i<hz*6;i++){time+=1/hz;lava.tick(1/hz)}
  assert(!lava.snapshot().cut);assert.equal(hp-p.hp,action==='hit'?1:0);
  assert.equal(lava.snapshot().proof[0],action==='hit'?0:1)
 }
 for(const fast of [true,false]){
  enterLava(37,'host');kills=spawned=45;spawn(144);
  const f=missionObjects;assert(lava.snapshot().cut);for(let i=0;i<4;i++)f[i].done=true;
  finishTask(f[4]);assert(!lava.snapshot().cut);
  time+=fast?1.3:2.3;finishTask(f[5]);assert.equal(f[6].hp,fast?2:4);assert.equal(f[7].hp,f[6].hp);
  kills=spawned=60;spawn(720);assert(lava.snapshot().cut);
  const before=json(lava.snapshot()),packet=json(compactFrame(link,linkSnapshot()));
  link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
  assert.deepEqual(json(lava.snapshot()),before);draw();
  for(const patch of [{proof:[]},{proof:Array(8).fill(Infinity)},{cut:{at:99,dir:99,passed:1}}]){
   lava.read({...before,...patch,flash:6});assert.deepEqual(json(lava.snapshot()),before)
  }
 }
 console.log('PASS 3 lava fronts at 30/60/120 Hz, fast/slow gate pair, compact sync and invalid snapshots');
 enterLava(34);const initial=score;
 for(let i=0;i<9;i++){time+=1;lava.perfect(p,'充能');lava.perfect(p,'充能')}
 assert.equal(score-initial,1200);assert.deepEqual(lava.snapshot().proof.slice(0,3),[9,9,6]);
 traceEvent('base_damage');assert.equal(lava.snapshot().proof[0],0);
 time+=1;lava.perfect(p,'充能');traceEvent('damage');assert.equal(lava.snapshot().proof[0],0);
 state='win';debrief('win');assert.equal($('rComboLabel').textContent,'完美连携');
 assert($('rCombo').textContent.includes('+1200'));enterLava(30);const prev=score;lava.perfect(p,'充能');
 assert.equal(score,prev);assert.equal(lava.snapshot().proof[1],0);
 console.log('PASS score cap, simultaneous actions, reset, win report and chapter boundary');
}
{
 for(const [when,expected] of [['early',4],['late',4],['miss',3],['over',5]]){
  enterLava(38);base.hp=when==='over'?5:3;
  if(when==='early'||when==='over'){currentLava();time+=4.8}
  finishTask(missionObjects[0]);
  if(when==='late'||when==='miss'){assert.equal(base.hp,3);time+=when==='late'?2.9:3.1;currentLava()}
  assert.equal(base.hp,expected,when);
  time+=6;currentLava();assert.equal(base.hp,expected,'one service per ring')
 }
 enterLava(33);base.hp=2;finishTask(missionObjects[0]);assert.equal(base.hp,3);
 finishTask(missionObjects[0]);assert.equal(base.hp,3);
 console.log('PASS mine cart repair, flight charge on both sides of the ring, timeout, cap and duplicate guards')
}

}
if(combos232){
const asJSON=o=>JSON.parse(JSON.stringify(o));
function peer232(){
 const frame=asJSON(compactFrame(link,linkSnapshot()));
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,frame);
 assert.equal(link.lastSnapshotSeq,frame.seq)
}
function chase232(n,mode='solo'){
 startLava(n,mode);
 const e=foes.find(a=>a.ace);
 Object.assign(p,{x:450,y:219,inv:0,boost:0,alt:0});if(ally)Object.assign(ally,{x:810,y:87,alt:1,inv:0});
 const next=()=>{time=lavaAce.snapshot()[2]+.001;lavaAce.tick(.001)};
 next();
 if(n===40){
  assert(lavaAce.pulse(p));next();next();
  assert.equal(lavaAce.attack,'火雨')
 }
 next();if(ally)ally.alt=0;assert(lavaAce.chasing);
 assert.equal(p.hp,3);assert(lavaAce.danger(p)>2);p.inv=0;
 return e
}
for(const n of [35,40]){
 for(const hz of [30,60,120])for(const action of ['miss','away','dash','fly','pulse','rescue']){
  const e=chase232(n,action==='rescue'?'host':'solo');
  const h=p.hp,def=lavaAce.snapshot(),dt=1/hz,at=def[2];
  assert.equal(def[0],n===35?7:8);
  if(n===40){p.x+=100;p.y+=72;assert(isFinite(lavaAce.danger(p)));p.x-=100;p.y-=72}
  while(time+dt<at-.000001){time+=dt;lavaAce.tick(dt);assert.equal(p.hp,h)}
  if(action==='away'){p.y-=100;assert(!Number.isFinite(lavaAce.danger(p)))}
  if(action==='fly')Object.assign(p,{alt:1,flightSpan:1.1,flight:1});
  if(action==='dash')p.boost=.2;
  if(action==='rescue'||action==='pulse')assert(lavaAce.pulse(action==='rescue'?ally:p));
  time=at+.001;lavaAce.tick(dt);
  assert.equal(lavaAce.snapshot()[0],5);assert.equal(p.hp,action==='miss'?1:h,action);
  time+=.2;lavaAce.tick(.2);assert.equal(p.hp,action==='miss'?1:h);
  const boosted=false; // A rescue after a missed opener does not prime the bonus.
  assert.equal(lavaAce.snapshot()[24],boosted?1:0);
  const hit=()=>lavaAce.hit(e,{x:e.x,y:e.y,vx:440,vy:0,team:'player'});
  let hp=e.hp;hit();assert.equal(hp-e.hp,boosted?4:1);
  hp=e.hp;time+=.41;hit();assert.equal(hp-e.hp,1,'no double bonus')
 }
 chase232(n,'host');const saved=asJSON(lava.snapshot());peer232();
 assert(lavaAce.chasing);assert.deepEqual(asJSON(lava.snapshot()),saved);
 assert(lavaAce.hint().includes('安全'));draw();
 const broken=[...saved.ace];broken[0]=n===35?8:7;lavaAce.read(broken);assert(!lavaAce.blocking)
}
console.log('PASS chained hammers and shears, geometry, remote save, single retaliation, guest and invalid cross-chapter state');
for(const hz of [30,60,120])for(const counter of [true,false]){
 startLava(40);const e=foes.find(q=>q.ace),dt=1/hz;
 const a=lavaAce.snapshot();a[0]=3;a[8]=3;a[1]=time;a[2]=time+1.35;
 e.acePhase=3;lavaAce.read(a);assert(lavaAce.closing);
 Object.assign(e,{x:288,y:195});Object.assign(p,{x:492,y:195,alt:+counter,flight:1,flightSpan:1.1,boost:0,inv:0});
 const h=p.hp,arrival=time+lavaAce.danger(p);
 assert(Math.abs(arrival-time-1.35-(388-204-13)/184)<.001);
 while(time+dt<arrival-.0001){time+=dt;lavaAce.tick(dt);assert.equal(p.hp,h)}
 time=arrival+.0001;lavaAce.tick(dt);assert.equal(p.hp,counter?h:h-2);
 while(lavaAce.closing){time+=dt;lavaAce.tick(dt);assert(time<arrival+4)}
 assert.equal(p.hp,counter?h:h-2);assert.equal(lavaAce.echoing,!counter)
}
console.log('PASS Phoenix contracting halo arrival and single hit, flight, and follow-up at 30/60/120 Hz');
for(const hz of [30,60,120])for(const i of [0,2,4]){
 enterLava(32,'host');kills=missionObjects[i].opens*5;const goal=missionObjects[i],next=missionObjects[i+1];
 for(let j=0;j<i;j++)missionObjects[j].done=true;
 finishTask(goal);const gate=asJSON(lava.snapshot().arcGate);assert(gate&&gate.id===i);
 Object.assign(p,{x:(goal.x+next.x)/2,y:(goal.y+next.y)/2,inv:0,alt:0,boost:0});
 const h=p.hp;time=gate.end-.001;lava.tick(1/hz);assert.equal(h,p.hp);
 time+=1/hz;lava.tick(1/hz);assert.equal(p.hp,h-1);p.inv=0;lava.tick(1/hz);assert.equal(p.hp,h-1);
 assert(taskReady(next));finishTask(next);assert(!lava.snapshot().arcGate);
 enterLava(32,'host');finishTask(missionObjects[0]);const pair=asJSON(lava.snapshot());peer232();assert.deepEqual(asJSON(lava.snapshot()),pair);
}
console.log('PASS three ring pairs, telegraph expiry, late recovery and online state at 30/60/120 Hz');
for(const wave of [2,6,8]){
 function beginClaw(){
  enterLava(38,'host');kills=spawned=wave*5;spawn(144);base.y=220;base.shield=0;
  const c=lava.snapshot().claw;assert(c);
  Object.assign(ally,{x:639,y:110,alt:0,boost:0});
  Object.assign(p,{x:base.x+49,y:base.y,alt:0,boost:0});
  return c
 }
 const c=beginClaw();
 for(let j=0;j<55;j++){time+=1/60;lava.tick(1/60)}
 if(c.side){
  assert(lava.snapshot().claw);p.alt=1;p.x=base.x-c.side*108;lava.tick(.01);assert(lava.snapshot().claw);
  p.x=base.x+c.side*108;lava.tick(.01)
 }
 assert(!lava.snapshot().claw&&base.shield>0);
 const pulse=asJSON(lava.snapshot().pulseFX);assert(pulse&&pulse.kind===3);peer232();assert.deepEqual(asJSON(lava.snapshot().pulseFX),pulse);
 const hit=beginClaw();p.x=734;time=hit.end+.01;lava.tick(.01);assert.equal(base.hp,4);base.shield=0;lava.tick(.01);assert.equal(base.hp,4);
 beginClaw();Object.assign(ally,{y:lava.line(),boost:.2});lava.tick(.01);assert(!lava.snapshot().claw&&base.shield>0);
 beginClaw();const saved=asJSON(lava.snapshot());peer232();assert.deepEqual(asJSON(lava.snapshot()),saved);
 lava.read({...saved,claw:{...saved.claw,side:9},cool:999});assert.deepEqual(asJSON(lava.snapshot()),saved)
}
console.log('PASS escort latch, correct and wrong air flank, partner charge, timeout and frame validation');
for(const n of [35,40]){
 for(const mode of ['solo','host']){
  startLava(n,mode);const e=foes.find(f=>f.ace);
  Object.assign(p,{x:435,y:203,inv:0,alt:0,boost:0});if(ally)ally.alt=1;
  const hit=()=>lavaAce.hit(e,{x:e.x,y:e.y,vx:440,vy:0,team:'player'});
  const next=(delta=.001)=>{time=lavaAce.snapshot()[2]+delta;lavaAce.tick(.001)};
  next();next(-.12);assert(lavaAce.pulse(p));assert.equal(lavaAce.snapshot()[24],1);
  let hp=e.hp;hit();assert.equal(e.hp,hp-4);hp=e.hp;time+=.5;hit();assert.equal(hp-e.hp,1);
  hp=e.hp;e.hp=(n===35?27:64)+1;time+=.5;hit();assert.equal(e.acePhase,2);
  assert(lavaAce.pulse(p));next();next();
  assert.equal(lavaAce.attack,n===35?'熔锤':'火雨');next();
  assert(lavaAce.echoing&&p.hp===3);assert.equal(lavaAce.attack,n===35?'纵锤':'焚羽');
  assert(lavaAce.hint().includes(n===35?'左右移':'上下移'));assert(lavaAce.danger(p)>1.95);
  if(mode==='host'){
   const saved=asJSON(lava.snapshot());peer232();assert.deepEqual(asJSON(lava.snapshot()),saved);draw();
   continue
  }
  if(n===35)p.x+=122;else p.y+=122;
  assert(!Number.isFinite(lavaAce.danger(p)));p.inv=0;next();assert.equal(p.hp,3);assert(!lavaAce.echoing);
  assert.equal(lavaAce.snapshot()[0],5);assert.equal(lavaAce.snapshot()[24],0)
 }
}
console.log('PASS opener primes one burst, stage changes, alternate axis escape and guest warning');

if(active233){
{
 const until=(seconds=0)=>{time=lavaAce.snapshot()[2]+seconds+.00001;lavaAce.tick(.001)};
 const shot=e=>lavaAce.hit(e,{team:'player',vx:441,vy:0,x:e.x,y:e.y});
 function vertical(mode='solo'){
  startLava(35,mode);const e=foes.find(v=>v.ace);
  Object.assign(p,{x:463,y:212,alt:0,boost:0,inv:0});
  until();assert(lavaAce.pulse(p));e.hp=28;shot(e);
  assert.equal(e.hp,27);assert.equal(lavaAce.attack,'纵锤');assert(lavaAce.vertical);
  assert(lavaAce.danger(p)>2.2);draw();return e
 }
 for(const hz of [30,60,120]){
  for(const opt of ['dodge','full','miss','save']){
   const e=vertical(),h=p.hp;
   const wait=()=>{let left=lavaAce.snapshot()[2]-time;while(left>1/hz){time+=1/hz;lavaAce.tick(1/hz);left=lavaAce.snapshot()[2]-time}};
   wait();assert.equal(h,p.hp);
   if(opt!=='miss')p.x+=98;
   if(opt==='save'){assert(lavaAce.pulse(p));assert(!lavaAce.chasing);continue}
   until();assert.equal(p.hp,opt==='miss'?h-2:h);assert.equal(lavaAce.attack,'回锤');assert(lavaAce.danger(p)>2);
   p.inv=0;wait();if(opt==='dodge')p.y-=93;else p.boost=.21;until();
   assert(!lavaAce.chasing);assert.equal(lavaAce.snapshot()[24],opt==='full'?2:0);
   const hp=e.hp;shot(e);assert.equal(hp-e.hp,opt==='full'?6:1);time+=.41;shot(e);assert.equal(hp-e.hp,opt==='full'?7:2)
  }
 }
 vertical('host');const stateBefore=asJSON(lava.snapshot());peer232();assert(lavaAce.vertical);
 assert.deepEqual(asJSON(lava.snapshot()),stateBefore);draw();
 const bad=stateBefore.ace.slice();bad[8]=1;lavaAce.read(bad);assert(!lavaAce.blocking)
}
console.log('PASS deliberate vertical opener, rotated return, cancel, one burst, hit cost and guest lane at 30/60/120 Hz');
{
 enterLava(34,'host');let items=missionObjects;
 shipLava(items[0],1.04);assert.equal(lava.snapshot().ops.express,1);
 kills=20;const item=items[1];placeLava(p,item);advanceTasks(.01);assert.strictEqual(cargo,item);
 const a=angle(base,item);Object.assign(p,{x:base.x+Math.cos(a)*174,y:base.y+Math.sin(a)*174});
 assert(d(p,base)>REPAIR_RADIUS);time+=.78;assert(lava.catchBox(p,item));
 draw();advanceTasks(.01);assert(!cargo&&item.done);assert(p.twinUntil>time);
 assert.equal(lava.snapshot().ops.express,2);assert(lava.achieved());
 const record=asJSON(lava.snapshot());peer232();assert.deepEqual(asJSON(lava.snapshot()),record);
 enterLava(34);items=missionObjects;shipLava(items[0],1.08);kills=20;shipLava(items[1],1.16);
 assert.equal(lava.snapshot().ops.express,0);assert(!lava.achieved());
 enterLava(39);assert(!lava.catchBox(p,missionObjects[0]))
}
console.log('PASS fast delivery relay, outer circle, normal delivery, missed streak, medal and guest restore');
{
 for(const hz of [30,60,120]){
  enterLava(39,'host');shipLava(missionObjects[0]);const origin=missionObjects[1];
  for(let i=0;i<3;i++){assert(spawn(150+i*215));Object.assign(foes.at(-1),{x:origin.x+i*106,y:origin.y,hp:3,shield:1,support:false})}
  finishTask(origin);assert.equal(lava.snapshot().ops.blast.step,0);
  for(let i=0;i<hz;i++){time+=1/hz;lava.tick(1/hz)}
  assert.equal(kills,3);assert.equal(foes.length,0);assert.equal(lava.snapshot().ops.blast.step,3);
  const rec=asJSON(lava.snapshot());draw();peer232();assert.deepEqual(asJSON(lava.snapshot()),rec);
  lava.read({...rec,ops:{...rec.ops,blast:{step:300}}});assert.deepEqual(asJSON(lava.snapshot()),rec);
  enterLava(39);shipLava(missionObjects[0]);time+=1.32;finishTask(missionObjects[1]);assert(!lava.snapshot().ops.blast)
 }
}
console.log('PASS blue ignition, three staggered kills, expired window, malformed replica and frame-rate parity');
{
 function lock(w){
  enterLava(38,'host');kills=spawned=w*5;spawn(144);
  Object.assign(base,{y:195,hp:5,shield:0});Object.assign(p,{x:840,y:311,alt:0,inv:0,boost:0});
  Object.assign(ally,{x:630,y:310,alt:0,boost:0,inv:0});
  time=lava.snapshot().claw.end+.001;lava.tick(.001);
  assert.equal(lava.snapshot().ops.convoy.kind,2);assert.equal(base.hp,4);
  return lava.snapshot().ops.convoy
 }
 for(const hz of [30,60,120]){
  lock(8);assert.equal(lava.snapshot().ops.convoy.plates,2);draw();
  const bullet={team:'player',r:4,x:264,y:116,alt:0,life:1};
  for(const i of [1,2]){shots.push({...bullet});time+=1/hz;lava.tick(1/hz);assert.equal(shots.at(-1).life,0)}
  assert.equal(lava.snapshot().ops.convoy.step,1);
  Object.assign(ally,{x:669,y:116,alt:1});time+=1/hz;lava.tick(1/hz);
  assert(!lava.snapshot().ops.convoy);assert.equal(base.hp,4);
  const c=lock(8);Object.assign(p,{x:base.x-63,y:base.y});time=c.start+2.85+.001;base.shield=Math.max(0,base.shield-2.851);lava.tick(.001);
  assert.equal(p.hp,2);assert.equal(base.hp,3);assert.equal(lava.snapshot().ops.convoy.step,1);
  Object.assign(p,{x:720,y:336,inv:0});time+=2.85;base.shield=0;lava.tick(.001);
  assert(!lava.snapshot().ops.convoy);assert.equal(base.hp,2);lava.tick(.001);assert.equal(base.hp,2)
 }
 lock(6);currentLava();assert(!lava.snapshot().ops.convoy);
 lock(8);const rec=asJSON(lava.snapshot());peer232();draw();assert.deepEqual(asJSON(lava.snapshot()),rec);
 for(const patch of [{step:-3},{plates:7},{last:2},{x:9000},{kind:7},{start:NaN}]){
  lava.read({...rec,ops:{...rec.ops,convoy:{...rec.ops.convoy,...patch}}});assert.deepEqual(asJSON(lava.snapshot()),rec)
 }
 enterLava(38);kills=spawned=10;spawn(144);placeLava(p,{x:base.x+64,y:base.y});time++;lava.tick(.9);
 assert.equal(lava.snapshot().ops.convoy.kind,1);const y=base.y;lava.train(.1);assert(base.y<y);
 enterLava(31);const empty=asJSON(lava.snapshot());assert(!empty.ops.convoy);lava.read(rec);assert.deepEqual(asJSON(lava.snapshot()),empty)
}
console.log('PASS ore rush, late mines, shoot, cross, absorb, rescue, cooldown, sync and cleanup at 30/60/120 Hz');
{
 enterLava(36);base.hp=3;secondary.hp=2;
 for(let i=0;i<3;i++){time+=.92;lava.takedown({x:52,y:105},'player')}
 assert(secondary.shield>0&&base.shield===0);secondary.shield=0;lava.protect('重弹拦截');assert.equal(secondary.shield,0);
 time+=13;lava.protect('重弹拦截');assert(secondary.shield>3);
 enterLava(34);lava.takedown({special:'M',lock:{at:time+.55}},'player');assert(base.shield>0);
 enterLava(30);lava.protect('三连击');assert(!base.shield)
}
console.log('PASS rapid takedown shield, emergency interception, weak tower selection, cooldown and level boundary');
for(const n of [35,40])for(const hz of [30,60,120]){
 startLava(n);base.shield=0;
 const bullet={x:80,y:162,vx:0,vy:0,life:2.2,alt:0,r:7,team:'enemy',heavy:true,armor:3};
 const counter={x:74,y:162,vx:475,vy:0,life:2,alt:0,r:4,team:'player'};
 for(let x=96;x<836;x+=18){bullet.x=x;counter.x=x-6;if(!shotBlockedBefore(bullet,0,1/hz)&&!shotBlockedBefore(counter,0,1/hz))break}
 assert(!shotBlockedBefore(bullet,0,1/hz)&&!shotBlockedBefore(counter,0,1/hz));
 shots.push(bullet);
 for(let i=0;i<3;i++){
  shots.push({...counter});interceptShots(1/hz);assert.equal(bullet.armor,2-i);
  if(i<2){assert.equal(shots.length,1);assert.equal(base.shield,0)}
 }
 assert.equal(shots.length,0);assert(base.shield>3);
 const h=base.hp;baseHit('enemy',base);assert.equal(base.hp,h)
}
console.log('PASS third hit on heavy ammunition protects the base during both boss fights at 30/60/120 Hz');

}
}
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,tests);
