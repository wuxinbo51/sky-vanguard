// Isolated fixtures. forgeFlights280.cjs separately drives entire levels by input.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
function enter(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999
}
const works=forge.works,snap=()=>forge.snapshot(),json=o=>JSON.parse(JSON.stringify(o));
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
 if(bossStage())for(const w of walls){
  assert(w.x+T<=290||w.x>=646||w.y+T<=80||w.y>=295,'boss runway '+level)
 }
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
for(const n of [1,50,60,70,81,100]){
 enter(n);assert(!forge.active&&!forge.achieved()&&!forge.mark(n)&&!forge.mastery(n));assert.equal(snap(),null)
}
for(const mode of ['solo','ai','host'])for(let n=71;n<=80;n++){
 enter(n,mode);paths();assert.equal(!!secondary,false);assert.equal(!!mod('e'),false);
 assert(N%5===0&&N>=50&&N<=65);
 assert.equal(waveCount(),attackPlan.length);
 assert.equal(bossStage(),n===75||n===80);assert(!forge.achieved()&&!forge.exReady());
 assert(Number.isInteger(forge.mark(n)[1])&&Number.isInteger(forge.mastery(n)[2]));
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
 assert.equal(objectiveDone(),true)
}
console.log('PASS 30 formations, reachable waypoints, repair zones, both spawns, activation and wave order');
function coherent(){
 const old=json(snap());
 assert(forge.read(old),'bad frame '+JSON.stringify(old));
 assert.deepEqual(json(snap()),old);
 const v=works.view();
 if(v){
  assert(!missionObjects.some(taskReady),'two competing tasks');
  if(v.express){
   const q=v.express;
   assert(navSafe(p,q.x,q.y)&&!thumbZone(q,q.r)&&d(v,q)>q.r+v.r);
  }
  // Enemy status banners may cross the default label slot as a siege
  // approaches. Test a direct overlap at the selected target and alternate pin.
  for(const point of [v,v.express].filter(Boolean)){
   const y=works.labelY({x:point.x,y:point.y+31});
   assert(y>=17&&y<=H-27&&Math.abs(y-point.y)>=point.r+17,'label under target '+level)
  }
  assert(!thumbZone(v,21),'target in controls '+level+' '+JSON.stringify(v));
  assert(!missionHint().includes('undefined'));
  if(v.action!=='fly')assert(navSafe(p,v.x,v.y),'wall under target '+level+' '+JSON.stringify(v))
 }
}
function hit(v){
 const q=works.view();
 assert(q&&q.action==='fire');
 const bullet={x:q.x+70,y:q.y,r:4,team:'player',life:1,remote:v!==p};
 assert(!works.intercept({...bullet,team:'enemy'},q.x-70,q.y));
 assert(!works.intercept({...bullet,life:0},q.x-70,q.y));
 assert(!works.intercept(bullet,q.x-70,q.y+90));
 assert(works.intercept(bullet,q.x-70,q.y));
 coherent()
}
function trigger(o,v=p,hz=60){
 kills=spawned=o.opens*5;v.boost=0;v.alt=0;
 assert(taskReady(o),'trigger '+level+' '+o.i);
 place(v,o,+(o.type==='R'));
 if(o.type==='D')finishTask(o,v);
 else advanceTasks(o.type==='C'?1.56:1/hz);
 coherent()
}
const levels=[71,72,73,74,76,77,78,79];
function approach(v,z,boost=true){
 place(v,z.express||z,+(z.action==='fly'));
 v.boost=boost?.21:0
}
function solve(hz,v=p,delay=0){
 for(let i=0;i<2&&works.alert;i++){
  if(delay)tick(delay,hz);
  coherent();const z=works.view();assert.equal(z.step,i);
  approach(v,z);tick(1,hz);coherent()
 }
 assert(!works.alert);assert(!works.pendingStrike)
}
for(const hz of [30,60,120])for(const n of levels)for(const reverse of [false,true]){
 enter(n);attackPlan[1]=attackPlan[2]=reverse?[144,468,792]:[792,468,144];
 for(const o of missionObjects){
  trigger(o,p,hz);
  const v=works.view();
  assert(v);assert(!v.bonus);assert(!v.step);
  assert(!missionObjects.some(taskReady));
  place(p,v,+(v.action!=='fly'));p.boost=.24;
  tick(1,hz);
  assert(works.view()?.step===0&&works.view().kind===v.kind);
  place(p,{x:468,y:330},1);p.boost=0;
  solve(hz,p,Math.floor(hz*.26));
  assert.equal(snap()[1],Math.min(forge.mark(n)[1],o.i+1));
  assert.equal(snap()[2],o.i+1);assert(base.shield>0);
 }
 assert(forge.achieved()&&forge.ready()&&forge.exReady(),'honors '+n);
 assert(objectiveDone());checkWin();assert.equal(state,'play')
}
console.log('PASS 30/60/120 Hz alternate routes, wrong altitude, compound steps and all honors');
for(const hz of [30,60,120])for(const n of levels)for(const reverse of [false,true]){
 enter(n);attackPlan[1]=attackPlan[2]=reverse?[144,468,792]:[792,468,144];
 for(const o of missionObjects){
  trigger(o,p,hz);
  const v=works.view();
  if([2,3,5,6,7].includes(v.kind)&&o.i%2){
   approach(p,v);tick(1,hz);assert.equal(works.view().step,1)
  }
  base.hp=5;base.shield=0;
  place(p,{x:465,y:326},1);p.boost=0;
  for(let i=0;works.alert&&i<hz*5;i++){
   if(i%Math.round(hz/10)===0)coherent();
   tick(1,hz)
  }
  const damage=[71,78].includes(n)&&!o.i?0:v.heavy&&!(v.kind===7&&o.i%2)?2:1;
  assert.equal(base.hp,5-damage,'single hit '+n+'/'+o.i);
  assert(!works.pendingStrike);assert.equal(snap()[2],0);
  tick(10,hz);assert.equal(base.hp,5-damage)
 }
 assert(objectiveDone()&&!forge.exReady()&&!forge.ready());
}
console.log('PASS every missed switch clears, timing, one strike, altitude immunity and path sampling');
for(const hz of [30,60,120]){
 for(const n of [72,77]){
  enter(n,'host');trigger(missionObjects[0],ally,hz);
  hit(p);assert.equal(works.view().hits,1);
  hit(ally);assert.equal(works.view().step,1);assert.equal(snap()[1],0);
  if(n===72){hit(ally);hit(p)}
  else{approach(ally,works.view());tick(1,hz)}
  assert(!works.alert);assert.equal(snap()[1],1);assert.equal(snap()[5],0)
 }
 for(const dist of [25,26]){
  enter(74);trigger(missionObjects[0],p,hz);
  const b=works.view().express;
  place(p,{x:b.x,y:b.y+dist});p.boost=.21;tick(1,hz);
  assert.equal(works.alert,dist===26);assert.equal(snap()[5],+(dist===25))
 }
 for(const n of [74,78])for(const off of [0,1]){
  enter(n);trigger(missionObjects[0],p,hz);
  if(n===78){approach(p,works.view());tick(1,hz);assert.equal(works.view().step,1)}
  const q=works.view();
  const point=n===74?{x:q.bx-86,y:q.by+53+off}:{x:q.bx+q.side*(122+off),y:q.by};
  place(p,point);p.boost=p.inv=0;
  assert.equal(Number.isFinite(works.danger(p)),!off);
  tick(Math.ceil(hz*q.left)+2,hz);assert.equal(p.hp,off?4:3)
 }
 enter(79);for(const o of missionObjects.slice(0,-1))o.done=true;
 trigger(missionObjects.at(-1),p,hz);
 kills=spawned=N;checkWin();assert.equal(state,'play');
 place(p,{x:440,y:320},1);tick(hz*5,hz);checkWin();assert.equal(state,'win');clearDebrief()
}
console.log('PASS split fire, dual pins, press and echo boundaries and deferred victory at three simulation rates');
let drills=0,heavy=0;
for(const n of levels){
 enter(n);const count=waveCount();
 for(let w=0;w<count;w++){
  enter(n);time=34+w*7;
  for(const o of missionObjects)if(o.opens<=w)o.done=true;
  kills=spawned=w*5;assert(spawn(468));
  const q=works.view();
  if(!q)continue;
  assert(q.bonus&&q.action==='fire');drills++;if(q.heavy)heavy++;
  const before=json(snap());
  for(let i=0;works.alert&&i<60;i++){coherent();tick(6)}
  assert(!works.alert);assert.equal(baseMin(),q.heavy?3:4);
  base.hp=5;time=q.start;assert(forge.read(before));guardBases(7);
  tick(320);assert.equal(base.hp,5);
  base.shield=0;time=q.start;assert(forge.read(before));
  while(works.alert)hit(p);
  assert(!works.alert&&base.shield>0);assert.equal(snap()[1]+snap()[2]+snap()[5],0)
 }
}
assert(drills>=8&&heavy>0);
console.log('PASS',drills,'drill runs with',heavy,'double hits, shield, path and independent interception');
for(const wire of [false,true])for(const n of levels){
 enter(n,'host');time=4;trigger(missionObjects[0],ally);
 let q=works.view();
 if([2,3,5,6,7].includes(q.kind)){
  approach(ally,q);tick();assert.equal(works.view().step,1)
 }
 tick(4);coherent();
 const expected=json(snap()),marker=json(works.view());
 const packet=json(wire?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq,'guest '+n);
 assert.equal(level,n);assert.deepEqual(json(snap()),expected);assert.deepEqual(json(works.view()),marker);
 for(const part of [null,[1,1],expected[3].map(()=>NaN),expected[3].map(()=>-1),[9,...expected[3].slice(1)]]){
  assert(!forge.read([n,0,0,part,...expected.slice(4)]));assert.deepEqual(json(snap()),expected)
 }
 assert(forge.read(expected));draw();assert.deepEqual(json(snap()),expected)
}
console.log('PASS raw and compact guest transfers, malformed data and read-only paint');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
