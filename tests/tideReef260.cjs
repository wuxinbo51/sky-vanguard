// Isolated fixtures. tideFlights260.cjs separately drives entire levels by input.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
function enter(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999
}
const reef=tide.reef,snap=()=>tide.snapshot(),json=o=>JSON.parse(JSON.stringify(o));
const place=(v,o,alt=0)=>Object.assign(v,{x:o.x,y:o.y,alt});
function tick(n=1,hz=60){
 for(let i=0;i<n;i++){time+=1/hz;fieldTick(1/hz)}
}
function paths(){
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
  assert(d(o,mission().tasks[o.i])<.1,'unexpected relocation '+where);
  assert(!thumbZone(o,22),'thumb '+where);
  assert(navSafe(p,o.x,o.y),'wall '+where);
  assert(valid.some(a=>o.type==='D'?d(o,a)<=177&&clearShot(a,o):d(o,a)<30),'route '+where)
 }
 for(const b of targets())assert(valid.some(a=>d(a,b)<REPAIR_RADIUS-8),'repair '+level);
 for(const v of [p,ally].filter(Boolean))assert(navSafe(v,v.x,v.y),'spawn '+level);
}
for(const n of [1,40,50,61,100]){
 enter(n);assert(!tide.active&&!tide.achieved()&&!tide.mark(n)&&!tide.mastery(n));assert.equal(snap(),null)
}
for(const mode of ['solo','ai','host'])for(let n=51;n<=60;n++){
 enter(n,mode);paths();assert.equal(!!secondary,n===56);assert.equal(!!mod('e'),n===59);
 assert(N%5===0&&N>=50&&N<=65);
 assert.equal(waveCount(),attackPlan.length);
 assert.equal(bossStage(),n===55||n===60);assert(!tide.achieved()&&!tide.exReady());
 assert(Number.isInteger(tide.mark(n)[1])&&Number.isInteger(tide.mastery(n)[2]));
 for(let w=0;w<waveCount();w++){
  assert(orderAt(w)&&!orderAt(w).includes('undefined'));
  assert.equal(attackPlan[w].length,3);
  for(let i=0;i<5;i++){
   kills=spawned=w*5+i;foes=[];assert(spawn());
   assert(Number.isFinite(foes[0].x+foes[0].hp));assert.equal(!!foes[0].ace,bossStage()&&spawned===N)
  }
 }
 enter(n,mode);
 for(const o of missionObjects){
  kills=o.opens*5-1;assert(!taskReady(o));kills++;assert(taskReady(o));
  assert(!missionHint().includes('undefined'));o.done=true;assert(!taskReady(o))
 }
 kills=N-1;checkWin();assert.equal(state,'play');
 assert.equal(objectiveDone(),n!==59)
}
console.log('PASS 30 formations, reachable waypoints, repair zones, both spawns, activation and wave order');
for(const hz of [30,60,120]){
 enter(51);place(p,missionObjects[0]);advanceTasks(.02);assert(!missionObjects[0].done);
 p.alt=1;advanceTasks(.02);tick(hz,hz);place(p,missionObjects[1],1);advanceTasks(.02);
 assert.equal(snap()[2],1);assert(base.shield>0);
 enter(51);finishTask(missionObjects[0]);tick(3*hz,hz);finishTask(missionObjects[1]);assert.equal(snap()[1],0);
 for(const x of [432,552]){
  enter(52);place(p,missionObjects[0]);advanceTasks(.02);assert(cargo);
  assert(navSafe(p,x,277));place(p,{x,y:277});tick(1,hz);assert.equal(reef.snapshot()[0],x===432?1:2);
  place(p,{x:x===432?552:432,y:277});tick(1,hz);assert.equal(reef.snapshot()[0],x===432?1:2);
  place(p,{x:base.x,y:base.y-58});advanceTasks(.02);assert(!cargo);
  assert(x===432?base.shield>=5:p.twinUntil>time+5);assert.equal(snap()[2],1)
 }
 enter(53);place(p,missionObjects[0]);advanceTasks(1.6);assert(reef.alert);
 const e={x:p.x+160,y:p.y,hp:2,shield:2,lock:{}};foes.push(e);
 p.boost=.22;tick(3,hz);assert(!reef.alert&&!e.lock&&!e.shield&&e.frozen>2);assert.equal(snap()[2],1);
 enter(53);finishTask(missionObjects[0]);place(p,missionObjects[0]);tick(hz*4,hz);
 p.boost=.2;tick(1,hz);assert.equal(snap()[2],0);
 for(const avoid of ['miss','alt','boost']){
  enter(54);kills=spawned=N;
  const o=missionObjects[0];finishTask(o);place(p,o);
  assert(reef.pendingStrike&&Number.isFinite(reef.danger(p)));
  assert(!taskReady(missionObjects[1]),'second anchor must wait for first strike');
  if(avoid!=='miss')p[avoid]=1;
  tick(2*hz,hz);
  assert(!reef.pendingStrike);assert.equal(p.hp,avoid==='miss'?3:4);
  assert.equal(snap()[2],avoid==='miss'?0:1);
  assert(taskReady(missionObjects[1]))
 }
 enter(54);kills=spawned=N;p.alt=1;
 for(const o of missionObjects){
  assert(!foes.length&&taskReady(o));
  finishTask(o);checkWin();assert.equal(state,'play');
  assert(!missionObjects.some(taskReady));tick(hz,hz);checkWin();assert.equal(state,'play');
  tick(hz,hz)
 }
 assert(tide.exReady());checkWin();assert.equal(state,'win');
 assert(progress.medals[54].includes(tide.mastery(54)[0]));clearDebrief();
 enter(56);base.hp=3;secondary.hp=4;
 finishTask(missionObjects[1]);tick(2*hz,hz);finishTask(missionObjects[0]);
 assert.equal(base.hp,4);assert(secondary.shield>5&&base.shield>5);
 enter(56);finishTask(missionObjects[0]);tick(2*hz,hz);finishTask(missionObjects[1]);
 assert(p.twinUntil>time+5);assert.equal(snap()[2],1);
 finishTask(missionObjects[2]);finishTask(missionObjects[3]);assert.equal(snap()[2],1);
 finishTask(missionObjects[5]);finishTask(missionObjects[4]);assert(tide.exReady()&&tide.achieved());
 enter(57);finishTask(missionObjects[0]);assert.equal(missionObjects[1].hp,1);
 tick(hz*4,hz);assert(missionObjects[1].hp>1);finishTask(missionObjects[1]);assert.equal(snap()[2],0);
 finishTask(missionObjects[3]);assert.equal(missionObjects[2].hp,1);
 tick(hz,hz);finishTask(missionObjects[2]);assert.equal(snap()[1],1);assert.equal(snap()[2],0);
 for(const sealed of [false,true]){
  enter(58);finishTask(missionObjects[0]);place(p,missionObjects[1]);advanceTasks(.02);assert(cargo);
  if(sealed)p.boost=.2;
  tick(6*hz,hz);place(p,{x:base.x,y:base.y-58});advanceTasks(.02);
  assert(!cargo&&missionObjects[1].done);assert.equal(snap()[2],+sealed)
 }
 enter(59);p.x=468;p.y=338;reef.convoy(3);assert.equal(base.y,332);
 kills=N;checkWin();assert.equal(state,'play');assert(!docked());assert(!objectiveDone());
 for(const o of missionObjects){
  tick(1,hz);finishTask(o);for(let j=0;j<hz;j++)reef.convoy(1/hz)
 }
 assert(escortArrived&&objectiveDone());assert.equal(base.y,72);
 for(const side of [-1,1]){
  Object.assign(p,{x:base.x,y:base.y});const guest={...p};
  for(let i=0;i<hz;i++){
   move(p,side*85/hz,0);guestShift(guest,side*85/hz,0,walls,targets())
  }
  assert(Math.abs(p.x-base.x)>50);assert.equal(p.x,guest.x)
 }
 const hp=base.hp;baseHit('enemy',base);assert.equal(base.hp,hp);
 for(const off of [74,75,86,96]){
  enter(59);kills=spawned=5;assert(spawn(468));
  const x=reef.snapshot()[10]+off;
  place(p,{x,y:206});if(off===86)p.alt=1;if(off===96)p.boost=.2;
  tick(6*hz,hz);assert.equal(p.hp,off===75?3:4);assert.equal(snap()[2],off===75?0:1)
 }
}
console.log('PASS 30/60/120 Hz pair windows, both rescue gates, sonar, late anchor, tower choice, mines, cargo, convoy and tide boundaries');
for(const wire of [false,true])for(let n=51;n<=60;n++){
 enter(n,'host');time=3;
 if(n===52){place(ally,missionObjects[0]);advanceTasks(.02);assert(cargo?.wing);place(ally,{x:432,y:277});tick()}
 else if(n===59){kills=spawned=5;assert(spawn(468));tick(122)}
 else finishTask(missionObjects[0],ally);
 const expected=json(snap()),goals=missionObjects.map(o=>[o.done,o.hp,o.progress]);
 const packet=json(wire?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq,'guest '+n);
 assert.equal(level,n);assert.deepEqual(json(snap()),expected);
 assert.deepEqual(missionObjects.map(o=>[o.done,o.hp,o.progress]),goals);
 if(n===52)assert(cargo&&!cargo.wing);
 for(const part of [null,[1,1],expected[3].map(()=>NaN),expected[3].map(()=>-1)]){
  tide.read([n,0,0,part,...expected.slice(4)]);assert.deepEqual(json(snap()),expected)
 }
 tide.read(expected);draw();assert.deepEqual(json(snap()),expected)
}
console.log('PASS 20 raw and compact transfers, validated state and read-only paint');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
