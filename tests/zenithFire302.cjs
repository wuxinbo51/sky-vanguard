// Stage 94. Fly both routes without forcing a collision or granting any charges.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const w=zenith.works,json=x=>JSON.parse(JSON.stringify(x)),snap=()=>json(zenith.snapshot());
const events=[],trace=traceEvent,count=name=>events.filter(e=>e===name).length;
traceEvent=(type,...args)=>{events.push(type);trace(type,...args)};
function check(){
 const old=snap();
 assert(zenith.read(old));draw();assert.deepEqual(snap(),old)
}
function tick(hz,n=1){
 for(let i=0;i<n;i++){time+=1/hz;fieldTick(1/hz)}
}
function start(i,hz,host=false){
 clearDebrief();level=94;state='play';coopMode=host;link=host?mock('host'):null;
 if(link)Object.assign(link,{round:1,started:true,connected:true});
 reset();clearTouch();time=5;spawnCD=999;events.length=0;
 const o=missionObjects[i],who=host?ally:p;
 for(const t of missionObjects.slice(0,i))t.done=true;
 kills=spawned=o.opens*5;
 assert(taskReady(o));finishTask(o,who);
 const q=w.view();assert.equal(q.step,0);
 Object.assign(who,{alt:0,x:q.x,y:q.y,boost:0});
 tick(hz);assert.equal(w.view().step,1);check();base.hp=3;
 return who
}
function fly(v,hz,fast){
 const z=w.view(),goal=fast?z.express:z;
 assert(navLine(v,v,goal));
 for(let i=1;i<=hz*2&&w.alert;i++){
  const a=angle(v,goal);
  v.x+=Math.cos(a)*182/hz;v.y+=Math.sin(a)*182/hz;
  v.boost=fast&&d(v,goal)<48?.16:0;tick(hz);
  assert(navSafe(v,v.x,v.y));if(!(i%10))check()
 }
 assert(!w.alert);assert.equal(count('zenith_miss'),0);
 const n=count('zenith_absorb');
 assert(n>0&&n<=3);assert.equal(count('zenith_return'),1);
 assert.equal(base.hp,fast?3:4);assert.equal(count('zenith_gemroute'),+fast);
 assert.equal(count('zenith_eruption'),1);v.boost=0;return n+Number(fast)
}
for(const hz of [30,60,120])for(const i of [0,1,2,3])for(const fast of [true,false]){
 const ammo=fly(start(i,hz),hz,fast);
 tick(hz,hz);assert.equal(count('zenith_wave'),0);
 const normal={x:base.x,y:base.y-44,hp:9,shield:0};
 const siege={x:455,y:82,hp:9,shield:1,lock:{at:time+3}};
 foes=[normal,siege];tick(hz);
 assert.equal(siege.shield,0);assert.equal(siege.hp,9);assert.equal(normal.hp,9);
 tick(hz,hz*2);assert.equal(count('zenith_wave'),ammo);
 assert.equal(normal.hp+siege.hp,19-ammo);check();
 tick(hz,hz*5);assert.equal(count('zenith_wave'),ammo)
}
console.log('PASS 24 obstacle-free routes, shields, both altar payoffs, queued shots, siege priority and charge conservation');
for(const hz of [30,60,120]){
 const v=start(3,hz);v.alt=1;base.shield=0;
 tick(hz,hz*5);
 assert.equal(base.hp,1);assert(!w.alert);
 assert.equal(count('zenith_absorb'),0);assert.equal(count('zenith_burn'),1);
 assert.equal(count('zenith_miss'),1);assert.equal(count('base_damage'),1);
 fly(start(1,hz),hz,true);tick(hz,hz*7);
 foes=[{x:433,y:177,hp:4}];tick(hz);assert.equal(count('zenith_wave'),0);check()
}
console.log('PASS high flight cannot absorb, single breach on timeout, empty salvos expire');
for(const compact of [true,false])for(const delivered of [true,false]){
 const v=start(0,60,true);
 if(delivered)fly(v,60,true);
 else{tick(60,26);assert.equal(w.view().owner,2);assert.equal(w.view().shield.x,v.x)}
 const old=snap(),view=json(w.view());
 const pkt=json(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,pkt);
 assert(link.started&&link.lastSnapshotSeq===pkt.seq);assert.deepEqual(snap(),old);
 assert.deepEqual(json(w.view()),view);check();
 // Fields immediately following the 16 common task fields.
 for(const [field,bad] of [[16,8],[17,-1],[18,W+1],[19,H+1],[20,time+50],[21,2],[22,5],[23,4],[24,time+20]]){
  const next=json(old);next[3][field]=bad;
  assert(!zenith.read(next));assert.deepEqual(snap(),old);assert(zenith.read(old))
 }
}
console.log('PASS remote ownership, active and banked fire, full and compressed transfers and invalid packets');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
