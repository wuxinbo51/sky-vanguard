// Geometry/interception fixtures for the two constellation routes and the
// inertial tow. See orbitFlights290.cjs for mission play using normal inputs.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const w=orbit.works,stars=w.stellar,json=o=>JSON.parse(JSON.stringify(o));
function begin(n,online=false){
 level=n;state='play';coopMode=online;link=online?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999;time=5;
}
function frame(hz,n=1){
 for(let i=0;i<n;i++){time+=1/hz;fieldTick(1/hz)}
}
const launch=(slot,v=p)=>{
 const o=missionObjects[slot];
 kills=spawned=o.opens*5;v.boost=v.alt=0;
 Object.assign(v,{x:o.x,y:o.y});
 finishTask(o,v);assert(w.alert);assert.equal(w.view().step,0)
};
const at=(o,hz,v=p,high=false,boost=false)=>{
 Object.assign(v,{x:o.x,y:o.y,alt:+high,boost:boost?.23:0});frame(hz)
};
const foe=(x,y,hp=9)=>({x,y,hp,kind:1,dir:0,r:14,shield:0,aim:0,fire:0,special:'M',frozen:0});
function replay(){
 const a=json(orbit.snapshot());
 assert(orbit.read(a));w.below();w.above();
 assert.deepEqual(json(orbit.snapshot()),a,'read-only drawing');
}
for(const hz of [30,60,120])for(const branch of [1,2])for(let slot=0;slot<4;slot++){
 begin(83);
 for(const prev of missionObjects.slice(0,slot))prev.done=true;
 launch(slot);at(w.view(),hz);
 const q=w.view(),alt=q.altStar;assert.equal(q.step,1);
 assert(navSafe(p,alt.x,alt.y)&&!thumbZone(alt,alt.r)&&d(q,alt)>alt.r+q.r);
 assert(w.hint().includes('金星')&&w.hint().includes('紫星'));
 at(alt,hz,p,true);assert.equal(w.view().step,1);replay();
 at(branch===2?alt:q,hz);assert.equal(w.view().step,2);
 assert.equal(stars.snapshot()[0],branch);
 const c=foe((q.bx+q.tx+q.x)/3,(q.by+q.ty+q.y)/3),r=foe(713,q.by+(713-q.bx)*(q.ty-q.by)/(q.tx-q.bx)),other=foe(216,191);
 foes=[c,r,other];at(w.view(),hz,p,false,true);
 assert(!w.alert);assert.equal(stars.snapshot()[7],branch);replay();
 frame(hz,Math.floor(.25*hz));
 assert.equal(r.hp,branch===2?6:9);assert.equal(c.hp,branch===1?5:9);assert.equal(other.hp,9);
 if(branch===1){
  assert(c.frozen>3);
  frame(hz,hz);Object.assign(other,{x:c.x,y:c.y});frame(hz);assert.equal(other.hp,5);
  frame(hz,hz);assert.equal(c.hp,5,'no repeated hits in the same trap')
 }
 replay();
 frame(hz,3*hz);const fresh=foe(c.x,c.y);foes.push(fresh);frame(hz);assert.equal(fresh.hp,9);
}
console.log('PASS 24 constellation trials, two routes, altitude, visibility, trap and beam, single damage, expiry');
for(const hz of [30,60,120]){
 begin(87);launch(0);at(w.view(),hz);
 assert(w.view().rock);const before=w.view().rock.x-p.x;
 for(let i=0;i<hz*.2;i++){p.x+=155/hz;frame(hz)}
 const lag=w.view().rock.x-p.x;
 assert(lag<before-10,'inertia');
 for(let i=0;i<hz*.35;i++){p.x-=155/hz;frame(hz)}
 assert(w.view().rock.x-p.x>10,'swing after reversal');
 const q=w.view().rock,b={x:q.x,y:q.y+47,life:1,team:'enemy',r:3};
 assert(w.intercept(b,q.x,q.y-47));
 assert(!w.intercept({...b,heavy:true},q.x,q.y-47));
 assert(!w.intercept({...b,alt:true},q.x,q.y-47));
 p.dir=0;p.boost=.21;frame(hz);
 assert(Math.abs(stars.snapshot()[12])>.01,'throw inherits angular velocity');
 assert(!w.view().rock);assert(!w.intercept(b,q.x,q.y-47));replay();
 begin(87);launch(0);at(w.view(),hz);
 p.dir=0;const rock=w.view().rock;
 const a=foe(rock.x+115,rock.y,2),b2=foe(rock.x+260,rock.y),miss=foe(rock.x+162,rock.y+64);
 foes=[a,b2,miss];
 dash();frame(hz);assert.equal(stars.snapshot()[7],3);
 frame(hz,Math.ceil(.47*hz));
 assert.equal(kills,1);assert.equal(b2.hp,6);assert.equal(miss.hp,9);
 at(w.view(),hz);assert(!w.alert);frame(hz,Math.ceil(.66*hz));assert.equal(b2.hp,6,'same victim after rebound');
 begin(87);launch(0);at(w.view(),hz);at(w.view(),hz);
 assert(!w.alert&&!stars.snapshot()[6]);assert(base.shield>0,'normal docking remains available');
}
console.log('PASS 30/60/120 Hz inertial deflection, shield consumption, swept launch and multi-hit, normal docking');
for(const mask of [0,1,2,3]){
 begin(89);
 for(let slot=0;slot<3;slot++){
  if(slot===1||!(mask&(slot?2:1))){missionObjects[slot].done=true;continue}
  launch(slot);const gate=w.view();
  at(gate,60,p,gate.action==='fly',true);at(w.view(),60,p,false,true);assert(!w.alert);
 }
 const n=+(!!(mask&1))+(!!(mask&2));
 assert.equal(w.flux.links(),n);
 launch(3);at(w.view(),60);p.dir=0;const q=w.view().rock;
 const upper=foe(q.x+210,q.y-51),lower=foe(q.x+210,q.y+51),middle=foe(q.x+210,q.y);
 foes=[upper,lower,middle];dash();frame(60);assert.equal(stars.snapshot()[15],n);replay();
 frame(60,15);assert.equal(middle.hp,n===1?6:9,'one charge is faster than none');
 frame(60,7);assert.equal(middle.hp,n===2?9:6);
 assert.equal(upper.hp,n===2?6:9);assert.equal(lower.hp,n===2?6:9);
 at(w.view(),60);assert(!w.alert);replay()
}
console.log('PASS 89 both single-link permutations, uncharged throw and two diverging rays');
for(const wire of [false,true])for(const n of [83,87]){
 begin(n,true);launch(0,ally);at(w.view(),60,ally);
 if(n===83)at(w.view().altStar,60,ally);
 else{ally.x+=2;frame(60);ally.boost=.21;frame(60)}
 const expected=json(orbit.snapshot()),v=json(w.view());
 const packet=json(wire?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq);
 assert.deepEqual(json(orbit.snapshot()),expected);assert.deepEqual(json(w.view()),v);
 const old=stars.snapshot();
 for(const bad of [null,[],old.map(()=>NaN),old.map(()=>-1),old.map(()=>Infinity),[9,...old.slice(1)]]){
  assert(!stars.read(bad));assert.deepEqual(stars.snapshot(),old)
 }
 replay();
}
console.log('PASS two-player raw and compact packets, guest visual state, rejected packets');
begin(82);assert(stars.snapshot().every(v=>v===0));
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
