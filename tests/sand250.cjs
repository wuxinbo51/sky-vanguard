// Chapter V. Fixtures for edge cases and host/guest replication only.
// Use sandFlights250.cjs for actual runs with no HP, objective or wave overrides.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
function enter(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999
}
const snap=()=>dunes.snapshot(),json=o=>JSON.parse(JSON.stringify(o));
const place=(v,o,alt=0)=>Object.assign(v,{x:o.x,y:o.y,alt});
function tick(n=1,hz=60){
 for(let i=0;i<n;i++){time+=1/hz;fieldTick(1/hz)}
}
function reach(m,hz=60){
 for(let i=0;i<7*hz&&snap()[0]!==m;i++)tick(1,hz);
 assert.equal(snap()[0],m,level+' expected '+m+' at '+time)
}
function boss(n,mode='solo',skip=true){
 enter(n,mode);kills=spawned=N-1;
 if(skip)missionObjects.forEach(o=>o.done=true);
 assert(spawn(468));return foes[0]
}
function seek(e){
 dunes.takeHit(e,{team:'player',x:e.x,y:e.y,vx:332,vy:-333,r:4})
}
function shot(v,s,remote=false){
 return dunes.intercept({team:'player',life:1,vx:420,vy:0,r:4,x:s[3]+5,y:s[4],remote},s[3]-11,s[4])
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
  assert(!thumbZone(o,22),'thumb '+where);
  assert(navSafe(p,o.x,o.y),'wall '+where);
  assert(valid.some(a=>o.type==='D'?d(o,a)<=177&&clearShot(a,o):d(o,a)<30),'route '+where)
 }
 for(const b of targets())assert(valid.some(a=>d(a,b)<REPAIR_RADIUS-8),'repair '+level)
}
for(const n of [1,30,40,51,100]){
 enter(n);assert(!dunes.active&&!dunes.achieved()&&!dunes.mark(n));assert.equal(snap(),null)
}
for(const mode of ['solo','ai','host'])for(let n=41;n<=50;n++){
 enter(n,mode);paths();assert.equal(!!secondary,n===44);assert.equal(!!mod('e'),n===47);
 assert.equal(N,[50,55,55,60,50,55,60,60,60,55][n-41]);
 assert.equal(waveCount(),attackPlan.length);
 assert.equal(bossStage(),n===45||n===50);assert(!dunes.achieved());
 for(let w=0;w<waveCount();w++){
  assert(orderAt(w)&&!orderAt(w).includes('undefined'));
  assert.equal(attackPlan[w].length,3);
  for(let i=0;i<5;i++){
   kills=spawned=w*5+i;foes=[];assert(spawn());
   assert(Number.isFinite(foes[0].x+foes[0].hp));assert.equal(!!foes[0].ace,bossStage()&&spawned===N)
  }
 }
 for(const o of missionObjects){
  kills=o.opens*5-1;assert(!taskReady(o));kills++;assert(taskReady(o));
  assert(!missionHint().includes('undefined'));o.done=true;assert(!taskReady(o))
 }
 kills=N-1;checkWin();assert.equal(state,'play');
 assert.equal(objectiveDone(),n!==47)
}
console.log('PASS 30 formations, routes, timed objectives, boss locks and level boundaries');
for(const hz of [30,60,120]){
 enter(41);const supply=missionObjects[0];place(p,supply);advanceTasks(.02);assert.strictEqual(cargo,supply);
 Object.assign(p,{y:264,boost:.22});tick(1,hz);assert(snap()[18]>time&&p.rapid>0);assert.equal(snap()[26],1);
 const after=score;tick(3,hz);assert.equal(score,after);
 enter(43);kills=spawned=10;spawn(468);assert(snap()[8]>time);
 tick(6*hz,hz);assert.equal(base.hp,4);assert(!snap()[8]);
 enter(43);kills=spawned=10;spawn(468);p.y=snap()[31];p.boost=.24;tick(1,hz);
 assert.equal(snap()[8],0);assert.equal(base.hp,5);assert(base.shield>0);
 enter(42);finishTask(missionObjects[0],p);
 const missile={x:p.x+44,y:p.y,vx:-215,vy:0,life:.45,r:4,team:'enemy',alt:0};
 shots.push(missile);tick(1,hz);assert.equal(missile.team,'player');assert(missile.vx>0);assert(missile.reflected);
 enter(43);finishTask(missionObjects[0],p);time+=2.1;tick(1,hz);finishTask(missionObjects[1],p);assert.equal(snap()[26],0);
 enter(44);base.hp=secondary.hp=3;finishTask(missionObjects[1],p);time+=2;finishTask(missionObjects[0],p);
 assert.equal(base.hp,4);assert.equal(secondary.hp,4);assert.equal(snap()[26],1);
 enter(46);finishTask(missionObjects[0],p);finishTask(missionObjects[1],p);assert.equal(missionObjects[2].hp,1);
 tick(3*hz,hz);assert.equal(missionObjects[2].hp,5);finishTask(missionObjects[2],p);assert(!snap()[26]);
 enter(47);p.x=468;p.y=350;dunes.convoy(3);assert.equal(base.y,331);
 kills=N;checkWin();assert.equal(state,'play');assert(!docked());assert(!objectiveDone());
 for(const o of missionObjects){
  tick(1,hz);finishTask(o,p);for(let j=0;j<hz;j++)dunes.convoy(1/hz)
 }
 assert(escortArrived&&objectiveDone());assert.equal(base.y,72);
 for(const side of [-1,1]){
  Object.assign(p,{x:base.x,y:base.y});const guest={...p};
  for(let i=0;i<hz;i++){
   move(p,side*85/hz,0);guestShift(guest,side*85/hz,0,walls,targets())
  }
  assert(Math.abs(p.x-base.x)>75);assert.equal(p.x,guest.x)
 }
 const hp=base.hp;baseHit('enemy',base);assert.equal(base.hp,hp);
 enter(48);reach(2,hz);place(p,missionObjects[0]);tick(1,hz);p.x+=106;tick(2*hz,hz);
 assert(missionObjects[0].done);assert.equal(snap()[26],1);assert.equal(p.hp,4);
 enter(49);kills=spawned=15;assert(spawn(468));assert.equal(snap()[0],6);
 const target=snap();for(let i=0;i<2;i++)assert(shot(p,target));
 assert.equal(snap()[26],1);assert.equal(snap()[0],0);
 enter(49);kills=spawned=15;assert(spawn(468));tick(hz*6,hz);assert.equal(base.hp,4);tick(hz*6,hz);assert.equal(base.hp,4);
}
console.log('PASS 30/60/120 Hz wind, mirror, relay, missed timing, convoy, ambush, shot and leak');
for(const hz of [30,60,120])for(const mode of ['solo','ai','host']){
 for(const n of [45,50]){
  const e=boss(n,mode,false);reach(8,hz);seek(e);assert.equal(e.hp,e.maxHp);
  missionObjects.forEach(o=>o.done=true);
  reach(n===45?2:5,hz);
  if(n===45){
   const a=snap();place(p,{x:a[3],y:a[4]});tick(1,hz);
   const locked=snap();assert.equal(locked[0],3);assert(locked[11]);assert(Number.isFinite(dunes.danger(p)));
   p.x+=110;tick(1,hz);assert.equal(snap()[3],locked[3]);assert.equal(dunes.danger(p),Infinity);
   reach(7,hz);assert.equal(p.hp,4);assert.equal(snap()[26],1)
  }else{
   assert(piloting().some(v=>Number.isFinite(dunes.danger(v))),n+' '+mode);for(const v of piloting())v.alt=1;reach(7,hz);assert.equal(p.hp,4);p.alt=0
  }
  const old=e.hp;seek(e);assert.equal(old-e.hp,n===45?6:5);const once=e.hp;seek(e);assert.equal(e.hp,once);
  tick(Math.ceil(.26*hz),hz);seek(e);assert.equal(e.hp,once-1);
  e.hp=e.maxHp*(n===45?1/2:2/3)+1;tick(Math.ceil(.27*hz),hz);seek(e);assert.equal(e.acePhase,2);
  if(n===45){
   reach(2,hz);const a=snap();place(p,{x:a[3],y:a[4]});tick(1,hz);p.alt=1;reach(4,hz);
   assert.equal(snap()[11],1);assert(dunes.alert);reach(7,hz);assert.equal(p.hp,4);assert(dunes.achieved())
  }else{
   reach(6,hz);const a=snap();const v=mode==='host'?ally:p;
   place(v,{x:a[3],y:a[4]});v.boost=.22;tick(1,hz);assert.equal(snap()[0],7);assert.equal(snap()[26],1);
   v.boost=0;e.hp=e.maxHp/3+1;seek(e);assert.equal(e.acePhase,3);
   reach(5,hz);p.alt=1;reach(6,hz);p.alt=0;
   const count=snap()[12];for(let i=0;i<count;i++)assert(shot(p,snap(),mode==='host'));
   assert(dunes.achieved());assert.equal(snap()[0],7)
  }
  assert.equal(dunes.snapshot()[26],2);
  if(n===50){
   e.hp=16;reach(5,hz);reach(6,hz);assert.equal(snap()[25],1);
   const startX=snap()[5],h=base.hp;let remaining=snap()[12];
   while(remaining--)assert(shot(p,snap()));
   assert.equal(snap()[25],2);assert((startX-468)*(snap()[5]-468)<=0);
   assert(snap()[2]-time>=4,'dash cooldown has time to recover');
   remaining=snap()[12];while(remaining--)assert(shot(p,snap()));
   assert.equal(snap()[25],-1);assert.equal(base.hp,h);assert.equal(snap()[0],7)
  }
  e.hp=1;seek(e);assert.equal(state,'win');assert(aceDown);assert(lastStrike);
  assert(progress.medals[n].includes(dunes.mark(n)[0]));clearDebrief();enter(n,mode);assert.equal(snap()[26],0);
 }
}
console.log('PASS both phase transitions, counter timing, final hit, medal persistence and retries in 18 cases');
for(const wire of [false,true])for(let n=41;n<=50;n++){
 if(n===45||n===50){boss(n,'host');reach(n===45?2:5)}
 else{
  enter(n,'host');time=3;
  if(n===41){place(ally,missionObjects[0]);advanceTasks(.02);assert(cargo?.wing)}
  else if(n===49){kills=spawned=15;spawn(468)}
  else if(n===48)tick();
  else finishTask(missionObjects[0],ally)
 }
 const expected=json(snap()),goals=missionObjects.map(o=>[o.done,o.hp,o.progress]);
 const packet=json(wire?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq,'guest '+n);
 assert.equal(level,n);assert.deepEqual(json(snap()),expected);
 assert.deepEqual(missionObjects.map(o=>[o.done,o.hp,o.progress]),goals);
 if(n===41)assert(cargo&&!cargo.wing);
 const bad=expected.slice();bad[0]=99;
 for(const part of [null,[1,1],bad,expected.map(()=>NaN)]){
  dunes.read(part);assert.deepEqual(json(snap()),expected)
 }
}
console.log('PASS 20 raw and compact host/guest transfers including cargo, attacks, objectives, incomplete packets');
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
