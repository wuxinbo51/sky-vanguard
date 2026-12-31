// Isolated fixtures. neonFlights270.cjs separately drives entire levels by input.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
function enter(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999
}
const streets=neon.streets,snap=()=>neon.snapshot(),json=o=>JSON.parse(JSON.stringify(o));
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
for(const n of [1,40,50,60,71,100]){
 enter(n);assert(!neon.active&&!neon.achieved()&&!neon.mark(n)&&!neon.mastery(n));assert.equal(snap(),null)
}
for(const mode of ['solo','ai','host'])for(let n=61;n<=70;n++){
 enter(n,mode);paths();assert.equal(!!secondary,n===67);assert.equal(!!mod('e'),false);
 assert(N%5===0&&N>=50&&N<=65);
 assert.equal(waveCount(),attackPlan.length);
 assert.equal(bossStage(),n===65||n===70);assert(!neon.achieved()&&!neon.exReady());
 assert(Number.isInteger(neon.mark(n)[1])&&Number.isInteger(neon.mastery(n)[2]));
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
 assert(neon.read(old),'bad frame '+JSON.stringify(old));
 assert.deepEqual(json(snap()),old);
 const v=streets.view();
 if(v){
  assert(!missionObjects.some(taskReady),'two competing tasks');
  if(v.express){
   const q=v.express;
   assert(navSafe(p,q.x,q.y)&&!thumbZone(q,q.r)&&d(v,q)>q.r+v.r);
   assert(missionObjects.every(o=>o.done||d(q,o)>q.r+32))
  }
  assert(!thumbZone(v,21),'target in controls '+level+' '+JSON.stringify(v));
  assert(!missionHint().includes('undefined'));
  if(v.action!=='fly')assert(navSafe(p,v.x,v.y),'wall under target '+level+' '+JSON.stringify(v))
 }
}
function hit(v){
 const q=streets.view();
 assert(q&&q.action==='fire');
 const bullet={x:q.x+70,y:q.y,r:4,team:'player',life:1,remote:v!==p};
 assert(!streets.intercept({...bullet,team:'enemy'},q.x-70,q.y));
 assert(!streets.intercept({...bullet,life:0},q.x-70,q.y));
 assert(!streets.intercept(bullet,q.x-70,q.y+90));
 assert(streets.intercept(bullet,q.x-70,q.y));
 coherent()
}
function trigger(o,v=p,hz=60){
 kills=spawned=o.opens*5;v.boost=0;v.alt=0;
 assert(taskReady(o),'trigger '+level+' '+o.i);
 place(v,o,+(o.type==='R'));
 if(o.type==='S'){
  advanceTasks(1/hz);assert.equal(carrier(),v);assert.equal(cargo,o);tick(1,hz)
 }else if(o.type==='D')finishTask(o,v);
 else advanceTasks(o.type==='C'?1.56:1/hz);
 coherent()
}
function solve(hz,v=p){
 let z=streets.view();assert(z);
 place(v,z.express||z,+(z.action==='fly'));v.boost=.22;
 tick(1,hz);coherent();
 if(streets.alert){
  assert(z.kind===5);assert.equal(streets.view().action,'dash');
  place(v,streets.view());v.boost=.22;tick(1,hz);coherent()
 }
 assert(!streets.alert);
 if(level===64&&!z.bonus){
  assert(cargo);
  place(v,{x:base.x,y:base.y-82});advanceTasks(1/hz);
  assert(!cargo);coherent();tick(1,hz);coherent()
 }
}
for(const n of [61,62,63,64,66,67,68,69]){
 const layouts=[];
 for(const reverse of [false,true]){
  enter(n);
  attackPlan[1]=attackPlan[2]=reverse?[792,468,144]:[144,468,792];
  const pts=[];
  for(const o of missionObjects){
   trigger(o);
   const z=streets.view();pts.push([z.ax,z.ay,z.tx,z.ty]);
   place(p,{x:470,y:355},1);
   for(let j=0;j<40;j++){tick(1,30);coherent()}
   solve(60)
  }
  layouts.push(pts);
  assert(neon.achieved()&&neon.exReady());
  const w=attackPlan.findIndex((_,i)=>neon.peak(i)&&i>=2);
  previousLane=null;
  assert([144,792].includes(neon.lane(468,w,0)),'outside lane '+n);
  assert.equal(neon.lane(144,w,1),468)
 }
 // Twin-city arcs keep the landing point fixed on the receiving bank.
 if(n!==67)assert.notDeepEqual(layouts[0],layouts[1],'repeat course '+n)
}
console.log('PASS mirrored attacks, 16 main courses, alternate targets, 30 Hz path sampling');
for(const hz of [30,60,120]){
 for(const n of [61,62,63,64,66,67,68,69]){
  enter(n);
  for(const o of missionObjects){
   trigger(o,p,hz);tick(hz/2,hz);coherent();solve(hz);
   assert.equal(snap()[2],o.i+1);
   assert(base.shield>0)
  }
  assert(neon.achieved()&&neon.exReady()&&neon.ready(),'honors '+n);
  checkWin();assert.equal(state,'play');
  enter(n);
  for(const o of missionObjects){
   trigger(o,p,hz);
   place(p,{x:470,y:355},1);
   for(let j=0;j<hz*5;j++){
    tick(1,hz);
    if(j%Math.floor(hz/5)===0)coherent()
   }
   assert(!streets.pendingStrike);
   if(cargo){place(p,{x:base.x,y:base.y-61});advanceTasks(1/hz);assert(!cargo)}
   assert(o.done)
  }
  assert(objectiveDone()&&!neon.achieved()&&!neon.ready());
  assert.equal(snap()[2],0)
 }
 for(const n of [62,63]){
  enter(n,'host');trigger(missionObjects[0]);
  const k=streets.view().hits;
  for(let i=0;i<k;i++){
   hit(i%2?ally:p);
   if(i<k-1)assert.equal(streets.view().hits,k-1-i)
  }
  assert.equal(snap()[2],1);assert.equal(snap()[5],0);
  enter(n);trigger(missionObjects[0]);
  const f=streets.view();
  place(p,f);p.alt=1;p.boost=.2;
  tick(1,hz);assert(streets.alert);
  p.boost=0;p.alt=0;
  tick(hz*5,hz);assert.equal(p.hp,n===63?3:4);assert.equal(base.hp,4);
  tick(hz*5,hz);assert.equal(base.hp,4);
 }
 for(const off of [33,34]){
  enter(63);trigger(missionObjects[0]);
  const z=streets.view();place(p,{x:z.x+off,y:90});
  assert.equal(Number.isFinite(streets.danger(p)),off===33);
  tick(hz*3,hz);assert.equal(p.hp,off===33?3:4)
 }
 for(const off of [212,213]){
  enter(68);trigger(missionObjects[0]);
  const z=streets.view();place(p,{x:z.ax+off,y:z.ay});
  assert.equal(Number.isFinite(streets.danger(p)),off===212);
  tick(hz*3,hz);assert.equal(p.hp,off===212?3:4)
 }
 enter(64,'host');trigger(missionObjects[0],ally,hz);assert(cargo.wing);
 place(p,streets.view());p.boost=.18;tick(2,hz);assert(streets.alert,'only carrier can stamp');
 ally.hp=0;advanceTasks(1/hz);tick(1,hz);assert(!cargo&&!streets.alert);
 assert(taskReady(missionObjects[0]),'dropped parcel selectable');
 enter(64);trigger(missionObjects[0],p,hz);
 place(p,{x:base.x,y:base.y-62});advanceTasks(1/hz);
 assert(!cargo&&!streets.alert&&!neon.achieved());coherent();
 // Even if another pilot is already waiting on the parcel, no old
 // stamp or expired window may survive a same-tick transfer of custody.
 for(const stamp of [true,false]){
  enter(64,'host');const o=missionObjects[0];trigger(o,p,hz);
  if(stamp){place(p,streets.view());p.boost=.18;tick(1,hz)}
  else{place(p,base,1);tick(hz*4,hz)}
  assert(!streets.alert&&cargo);
  place(ally,o);p.hp=0;
  tick(1,hz);advanceTasks(1/hz);tick(1,hz);coherent();
  assert(carrier()===ally&&streets.view()?.kind===4&&streets.view().left>3);
  assert(missionHint().startsWith('队友'));place(ally,{x:base.x,y:base.y-60});advanceTasks(1/hz);
  assert(!cargo&&!streets.alert&&snap()[1]===0&&snap()[5]===0)
 }
 enter(67,'host');trigger(missionObjects[0],ally,hz);
 place(p,{x:299,y:290});tick(3*hz,hz);assert.equal(base.hp,5);assert.equal(secondary.hp,4);
 trigger(missionObjects[1],p,hz);solve(hz,ally);assert(secondary.shield>4&&base.shield>4);
 enter(69);for(const o of missionObjects.slice(0,-1))o.done=true;
 trigger(missionObjects.at(-1));kills=spawned=N;
 checkWin();assert.equal(state,'play');assert(streets.pendingStrike);
 tick(hz*3,hz);checkWin();assert.equal(state,'win');clearDebrief()
}
console.log('PASS 30/60/120 Hz all eight routes, optional expiry, simultaneous pilots, hit tests, geometry boundaries, failed delivery and late victory');
for(const n of [61,66])for(const idx of [0,1,2,3])for(const second of n===66?[true,false]:[false]){
 enter(n);
 missionObjects.slice(0,idx).forEach(o=>o.done=true);
 trigger(missionObjects[idx]);
 if(second){
  place(p,streets.view(),1);tick();assert.equal(streets.view().kind,6)
 }
 const z=streets.view(),cost=idx<2?0:n===66&&idx===3?2:1;
 assert.equal(z.armed,cost>0);assert.equal(z.heavy,cost===2);
 if(cost)assert(missionHint().includes('−'+cost));
 place(p,{x:472,y:360},1);
 tick(60*6);
 assert.equal(base.hp,5-cost);assert(!streets.pendingStrike)
}
enter(67);secondary.hp=2;trigger(missionObjects[0]);solve(60);
assert.equal(secondary.hp,3);assert.equal(base.hp,5);
console.log('PASS 12 practice vs armed misses, both relay legs and weakest-city repair');
for(const hz of [30,60,120]){
 for(const dx of [null,26,27]){
  enter(64);
  trigger(missionObjects[0],p,hz);
  const z=streets.view(),q=z.express;
  place(p,dx===null?z:{x:q.x-dx,y:q.y});p.boost=.22;tick(1,hz);coherent();
  if(dx===27){assert(streets.alert);assert.equal(streets.snapshot()[13],0);continue}
  assert.equal(streets.snapshot()[13],dx===null?1:2);
  place(p,{x:base.x,y:base.y-62});advanceTasks(1/hz);
  assert.equal(snap()[1],1);assert.equal(snap()[5],+(dx===26))
 }
 for(const extra of [0,1]){
  enter(66);trigger(missionObjects[0],p,hz);place(p,{x:470,y:355},1);
  tick(Math.round(1.8*hz)-2+extra,hz);solve(hz);
  assert.equal(snap()[1],1);assert.equal(snap()[5],1-extra)
 }
}
console.log('PASS express gate boundary, gold delivery, time limit and next frame at three speeds');
let reinforcements=0,doubleHits=0;
for(const n of [61,62,63,64,66,67,68,69]){
 enter(n);
 const waves=waveCount();
 for(let w=0;w<waves;w++){
  enter(n);time=30+7*w;
  for(const o of missionObjects)if(o.opens<=w)o.done=true;
  kills=spawned=5*w;assert(spawn(468));
  const z=streets.view();
  if(!z)continue;
  assert(z.bonus&&z.action==='fire');reinforcements++;
  const before=json(snap());
  assert(neon.read(before));
  for(let c=0;c<20;c++){coherent();tick(14)}
  if(streets.alert){coherent();tick(30)}
  assert(!streets.alert);
  if(z.heavy){
   assert.equal(baseMin(),3,'unshielded heavy wave '+level+'/'+w);
   doubleHits++
  }else assert.equal(baseMin(),4);
  time=30+7*w;assert(neon.read(before));guardBases(8);
  for(const b of targets())b.hp=5;
  tick(6*60);assert.equal(baseMin(),5);
  time=30+7*w;assert(neon.read(before));
  for(const b of targets())b.shield=0;
  solve(60);assert.equal(snap()[1]+snap()[2]+snap()[5],0);
  assert(base.shield>0)
 }
}
assert(reinforcements>=12&&doubleHits>0);
console.log('PASS',reinforcements,'reinforcement windows with',doubleHits,'double-hit alerts, shield, miss and counter');
// Guests must see the same double-damage warning as the host.
for(const wire of [false,true]){
 enter(64,'host');time=17;kills=spawned=10;assert(spawn(468));
 const e=foes[0];assert.equal(e.special,'M');assert(e.highYield);
 primeThreat(e,p);
 const packet=json(wire?compactFrame(link,linkSnapshot()):linkSnapshot());
 resolveThreat(e);assert.equal(base.hp,3);
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(foes[0].highYield&&foes[0].lock&&foes[0].lock.at>time);draw()
}
for(const wire of [false,true])for(let n=61;n<=70;n++){
 enter(n,'host');time=3;trigger(missionObjects[0],ally);tick(12);coherent();
 const expected=json(snap()),goals=missionObjects.map(o=>[o.done,o.hp,o.progress]),marker=json(streets.view());
 const packet=json(wire?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq,'guest '+n);
 assert.equal(level,n);assert.deepEqual(json(snap()),expected);
 assert.deepEqual(missionObjects.map(o=>[o.done,o.hp,o.progress]),goals);
 assert.deepEqual(json(streets.view()),marker);
 if(n===64)assert(cargo&&!cargo.wing);
 for(const part of [null,[1,1],expected[3].map(()=>NaN),expected[3].map(()=>-1),[9,...expected[3].slice(1)]]){
  assert(!neon.read([n,0,0,part,...expected.slice(4)]));assert.deepEqual(json(snap()),expected)
 }
 neon.read(expected);draw();assert.deepEqual(json(snap()),expected)
}
console.log('PASS optional racers, raw and compact guest transfer, validated state and read-only paint');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
