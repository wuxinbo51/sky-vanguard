// Isolated fixtures. zenithFlights300.cjs separately drives entire levels by input.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
function enter(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999
}
const works=zenith.works,snap=()=>zenith.snapshot(),json=o=>JSON.parse(JSON.stringify(o));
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
  assert(w.x+T<=245||w.x>=690||w.y+T<=70||w.y>=313,'boss runway '+level)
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
for(const n of [1,50,60,70,80,81,90]){
 enter(n);assert(!zenith.active&&!zenith.achieved()&&!zenith.mark(n)&&!zenith.mastery(n));assert.equal(snap(),null)
}
for(const mode of ['solo','ai','host'])for(let n=91;n<=100;n++){
 enter(n,mode);paths();assert.equal(!!secondary,false);assert.equal(!!mod('e'),false);
 assert(N%5===0&&(bossStage()?N===30:N>=55&&N<=70),'count '+n+' '+N);
 assert.equal(waveCount(),attackPlan.length);
 assert.equal(bossStage(),n===95||n===100);assert(!zenith.achieved()&&!zenith.exReady());
 assert(Number.isInteger(zenith.mark(n)[1])&&Number.isInteger(zenith.mastery(n)[2]));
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
 assert(zenith.read(old),'bad frame '+JSON.stringify(old));
 assert.deepEqual(json(snap()),old);
 const v=works.view();
 if(v){
  assert(!missionObjects.some(taskReady),'two competing tasks');
  if(v.express){
   const q=v.express;
   assert(navSafe(p,q.x,q.y)&&!thumbZone(q,q.r)&&d(v,q)>q.r+v.r,"alternate "+level+" "+JSON.stringify(q));
  }
  // Enemy status banners may cross the default label slot as a siege
  // approaches. Test a direct overlap at the selected target and alternate route.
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
 if(o.type==='R')v.flight=.02;
 if(o.type==='D')finishTask(o,v);
 else advanceTasks(o.type==='C'?1.56:1/hz);
 if(o.type==='R'){assert.equal(v.flight,FLIGHT_TIME);assert.equal(v.flightSpan,FLIGHT_TIME)}
 const label=works.payoff(o);
 assert(works.obstructs({x:v.x,y:v.y+24,life:1,max:1,label}),'duplicate prompt on player');
 assert(!works.obstructs({x:v.x,y:v.y+24,life:1,max:1,label:'装甲 −1'}));

 coherent()
}
const levels=[91,92,93,94,96,97,98,99];
function approach(v,z,boost=true){
 place(v,z.express||z,+(z.action==='fly'));
 v.boost=boost?.21:0
}
// Sample the entire trajectory even if the normal controller finishes it early.
for(const n of levels)for(const reverse of [false,true]){
 enter(n);attackPlan[1]=attackPlan[2]=reverse?[144,468,792]:[792,468,144];
 for(const o of missionObjects){
  trigger(o);
  for(let phase=0;phase<3&&works.alert;phase++){
   const begin=time,span=works.view().left;
   for(let i=0;i<=32;i++){time=begin+span*i/32;coherent()}
   time=begin;approach(p,works.view());tick()
  }
 }
}
console.log('PASS primary and secondary targets throughout each trajectory');
function solve(hz,v=p,delay=0){
 for(let i=0;i<3&&works.alert;i++){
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
  assert.equal(snap()[1],Math.min(zenith.mark(n)[1],o.i+1));
  assert.equal(snap()[2],o.i+1);assert(base.shield>0);
 }
 assert(zenith.achieved()&&zenith.ready()&&zenith.exReady(),'honors '+n);
 assert(objectiveDone());checkWin();assert.equal(state,'play')
}
console.log('PASS 30/60/120 Hz alternate routes, wrong altitude, compound steps and all honors');
for(const hz of [30,60,120])for(const n of levels)for(const reverse of [false,true]){
 enter(n);attackPlan[1]=attackPlan[2]=reverse?[144,468,792]:[792,468,144];
 for(const o of missionObjects){
  trigger(o,p,hz);
  const v=works.view();
  if([2,3,4,5,6,7,8].includes(v.kind)&&o.i%2){
   approach(p,v);tick(1,hz);assert.equal(works.view().step,1)
  }
  base.hp=5;base.shield=0;
  place(p,{x:465,y:326},1);p.boost=0;
  for(let i=0;works.alert&&i<hz*5;i++){
   if(i%Math.round(hz/10)===0)coherent();
   tick(1,hz)
  }
  const damage=n===91&&!o.i?0:v.heavy?2:1;
  assert.equal(base.hp,5-damage,'single hit '+n+'/'+o.i);
  assert(!works.pendingStrike);assert.equal(snap()[2],0);
  tick(10,hz);assert.equal(base.hp,5-damage)
 }
 assert(objectiveDone()&&!zenith.exReady()&&!zenith.ready());
}
console.log('PASS every missed switch clears, timing, one strike, altitude immunity and path sampling');
for(const hz of [30,60,120]){
 enter(93,'host');trigger(missionObjects[0],ally,hz);
 hit(p);assert.equal(works.view().hits,2);
 hit(ally);hit(p);assert(works.alert&&works.view().step===1);
 approach(ally,works.view());tick(1,hz);assert(!works.alert);assert.equal(snap()[1],1);assert.equal(snap()[5],0);
 for(const n of [94,98,99]){
  enter(n,'host');if(n===99)for(const o of missionObjects.slice(0,-1))o.done=true;
  trigger(n===99?missionObjects.at(-1):missionObjects[0],ally,hz);
  approach(ally,works.view());tick(1,hz);
  const shield=works.view().shield;
  const bullet={x:shield.x,y:shield.y+65,r:4,life:1,team:'enemy'};
  for(let i=0;i<6;i++)assert(works.intercept(bullet,shield.x,shield.y-65));
  assert.equal(works.view().caught,3);
  for(const key of ['alt','heavy'])assert(!works.intercept({...bullet,[key]:true},shield.x,shield.y-65));
  approach(p,works.view());tick(1,hz);assert(!works.alert);
 }
 for(const n of [91,94])for(const off of [0,1]){
  enter(n);trigger(missionObjects[0],p,hz);
  if(n===94){approach(p,works.view());tick(1,hz);assert(works.view().step)}
  time+=1/hz;const q=works.view().express;
  place(p,{x:q.x+q.r+off,y:q.y});p.boost=.21;fieldTick(1/hz);
  assert.equal(works.alert,!!off);assert.equal(snap()[5],+!off)
 }
 for(const n of [91,94]){
  enter(n);
  for(const o of missionObjects){
   trigger(o,p,hz);p.alt=0;let q=works.view();
   if(n===94){approach(p,q);tick(1,hz)}
   // No unintended completion if the pilot aims directly at the alternate.
   for(let i=0;i<hz*2&&works.alert;i++){
    q=works.view();assert(d(p,q)>q.r,'intercepted on the way to the blue route '+n+' / '+o.i);
    const a=angle(p,q.express);
    p.x+=Math.cos(a)*182/hz;p.y+=Math.sin(a)*182/hz;
    p.boost=d(p,q.express)<40?.2:0;tick(1,hz)
   }
   assert(!works.alert);assert.equal(snap()[5],Math.min(n===91?3:2,o.i+1))
  }
 }
 for(const off of [0,1]){
  enter(93);trigger(missionObjects[0],p,hz);
  const q=works.view();
  const point={x:q.x+67+off,y:q.y};
  place(p,point);p.boost=p.inv=0;
  assert.equal(Number.isFinite(works.danger(p)),!off);
  tick(Math.ceil(hz*q.left)+2,hz);assert.equal(p.hp,off?4:3)
 }
 enter(99);for(const o of missionObjects.slice(0,-1))o.done=true;
 trigger(missionObjects.at(-1),p,hz);
 kills=spawned=N;checkWin();assert.equal(state,'play');
 place(p,{x:440,y:320},1);tick(hz*5,hz);checkWin();assert.equal(state,'win');clearDebrief()
}
console.log('PASS team shots, moving shields, blue route clearance, edge distances and deferred victory');
let spears=0,heavy=0;
for(const n of levels){
 enter(n);const count=waveCount();
 for(let w=0;w<count;w++){
  enter(n);time=34+w*7;
  for(const o of missionObjects)if(o.opens<=w)o.done=true;
  kills=spawned=w*5;assert(spawn(468));
  const q=works.view();
  if(!q)continue;
  assert(q.bonus&&q.action==='fire');spears++;if(q.heavy)heavy++;
  const before=json(snap());
  for(let i=0;works.alert&&i<60;i++){coherent();tick(6)}
  assert(!works.alert);assert.equal(baseMin(),q.heavy?3:4);
  base.hp=5;time=q.start;assert(zenith.read(before));guardBases(7);
  tick(320);assert.equal(base.hp,5);
  base.shield=0;time=q.start;assert(zenith.read(before));
  while(works.alert)hit(p);
  assert(!works.alert&&base.shield>0);assert.equal(snap()[1]+snap()[2]+snap()[5],0)
 }
}
assert(spears>=8&&heavy>0);
console.log('PASS',spears,'spear runs with',heavy,'double hits, shield, path and independent interception');
for(const wire of [false,true])for(const n of levels){
 enter(n,'host');time=4;trigger(missionObjects[0],ally);
 let q=works.view();
 if([2,3,4,5,6,7,8].includes(q.kind)){
  approach(ally,q);tick();assert.equal(works.view().step,1)
 }
 tick(4);coherent();
 const expected=json(snap()),marker=json(works.view());
 const packet=json(wire?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq,'guest '+n);
 assert.equal(level,n);assert.deepEqual(json(snap()),expected);assert.deepEqual(json(works.view()),marker);
 for(const part of [null,[1,1],expected[3].map(()=>NaN),expected[3].map(()=>-1),[10,...expected[3].slice(1)]]){
  assert(!zenith.read([n,0,0,part,...expected.slice(4)]));assert.deepEqual(json(snap()),expected)
 }
 assert(zenith.read(expected));draw();assert.deepEqual(json(snap()),expected)
}
console.log('PASS raw and compact guest transfers, malformed data and read-only paint');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
