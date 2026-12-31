// Level 94. Compare straight flight with a real turn into the third ember.
// Route tests are flown without setting charge, moving a fireball or advancing
// the stage clock. Boundary and on-wire checks run on fresh stages below.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const w=zenith.works,get=w.view,copy=o=>JSON.parse(JSON.stringify(o)),snap=()=>copy(zenith.snapshot());
const log=traceEvent,events=[];
traceEvent=(name,data)=>{events.push([name,data]);log(name,data)};
const count=name=>events.filter(([k])=>k===name).length;
function check(){
 const old=snap(),wire=JSON.parse(JSON.stringify(old,(k,v)=>typeof v==='number'?Math.round(v*100)/100:v));
 assert(zenith.read(wire));assert(zenith.read(old));draw();assert.deepEqual(snap(),old)
}
let hz;
function tick(n=1){for(let i=0;i<n;i++){time+=1/hz;fieldTick(1/hz)}}
function enter(slot,host=false){
 clearDebrief();level=94;state='play';coopMode=host;link=host?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();time=5;spawnCD=999;events.length=0;
 const o=missionObjects[slot],v=host?ally:p;
 for(const t of missionObjects.slice(0,slot))t.done=true;
 kills=spawned=o.opens*5;
 assert(taskReady(o));finishTask(o,v);const q=get();
 Object.assign(v,{x:q.x,y:q.y,alt:0,boost:0});tick();
 assert(get().step&&get().ember);assert.equal(get().ember.r,28);
 assert(navSafe(v,get().ember.x,get().ember.y));assert(!thumbZone(get().ember,28));
 assert.equal(get().owner,host?2:1);base.hp=3;check();return v
}
function fly(v,where,stop,fast=false){
 for(let i=0;i<3*hz&&w.alert&&!stop();i++){
  const len=d(v,where),a=angle(v,where),step=Math.min(182/hz,len);
  v.x+=Math.cos(a)*step;v.y+=Math.sin(a)*step;
  assert(navSafe(v,v.x,v.y),'blocked '+JSON.stringify([get()?.slot,v.x,v.y]));
  v.boost=fast&&len<48?.16:0;tick()
 }
 v.boost=0;assert(stop());check()
}
function cross(v){
 const q=get(),lane={x:q.bx+q.side*118,y:q.by+(q.ay<180?56:-56)};
 fly(v,lane,()=>get()?.caught===2);
 assert(get().ember);assert.equal(count('zenith_flame'),0);
 assert.equal(snap()[3][16],3)
}
function collect(v){
 const q=get();assert(q.ember);
 fly(v,q.ember,()=>get()?.caught===3);
 assert(!get().ember);assert.equal(snap()[3][16],7);
 assert.equal(count('zenith_flame'),1);assert(missionHint().includes('满焰'));
 assert.equal(events.find(([k])=>k==='zenith_flame')[1].stage,q.slot+1)
}
function deliver(v,fast=false){
 const q=get();fly(v,fast?q.express:q,()=>!w.alert,fast);
 assert.equal(count('zenith_return'),1);assert.equal(count('zenith_eruption'),1);
 assert.equal(count('zenith_burn')+count('zenith_miss')+count('base_damage'),0)
}
for(hz of [30,60,120])for(let i=0;i<4;i++)for(const route of ['gold','heart','blue']){
 const v=enter(i),fast=route==='blue',full=route!=='gold';
 if(full){cross(v);collect(v)}
 const shot={x:105,y:295,team:'enemy',heavy:false,life:2},heavy={...shot,heavy:true};
 shots=[shot,heavy];deliver(v,fast);
 const n=count('zenith_absorb');assert.equal(n,full?3:2,'charges '+i+' '+hz+' '+route);
 assert.equal(count('zenith_flame'),+full);assert.equal(shot.life,full?0:2);
 assert.equal(heavy.life,2);assert.equal(base.hp,fast?3:4);
 assert.equal(count('zenith_gemroute'),+fast);
 const e=events.find(([k])=>k==='zenith_eruption')[1];
 assert.equal(e.kind,fast?'blue':'gold');assert.equal(e.stage,n);
 shots=[];tick(hz);assert.equal(count('zenith_wave'),0);
 const target={x:451,y:89,hp:9,shield:0};foes=[target];tick(2*hz);
 assert.equal(count('zenith_wave'),n+Number(fast));assert.equal(target.hp,9-n-Number(fast));
 tick(4*hz);assert.equal(target.hp,9-n-Number(fast));check()
}
console.log('PASS 36 flown routes at 30/60/120 Hz, four slots, direct gold versus full gold and blue, cleanup and stored salvo');
for(hz of [30,60,120])for(let i=0;i<4;i++){
 const v=enter(i);cross(v);v.alt=1;const a=get().ember;
 fly(v,a,()=>time-get().start>=1.4);
 assert.equal(get().caught,2);assert.equal(count('zenith_flame'),0);
 v.alt=0;v.x=a.x+a.r+1;v.y=a.y;tick();assert.equal(get().caught,2);
 v.x=a.x+a.r;tick();assert.equal(get().caught,2);
 v.x=a.x+a.r-.01;tick();assert.equal(get().caught,3);
 tick(3);assert.equal(count('zenith_flame'),1);assert.equal(count('zenith_absorb'),3);check()
}
console.log('PASS all upper and lower routes, high flight ignored, exact radius and no double absorption');
hz=60;
for(const compact of [true,false])for(const i of [0,2])for(const phase of [0,1,2]){
 const v=enter(i,true);cross(v);if(phase>=1)collect(v);if(phase===2)deliver(v,true);
 const old=snap(),marker=copy(get()),packet=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq);
 assert.deepEqual(snap(),old);assert.deepEqual(copy(get()),marker);check()
}
console.log('PASS full and compact guest transfer before and after the catch, and after delivery');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
