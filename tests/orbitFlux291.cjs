// Boundary, route and network tests for the normal missions in V0.29.1.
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

const flux=w.flux;
function verify(){
 replay();
 const old=json(orbit.snapshot());
 for(const slot of [null,[],[...flux.snapshot(),0],flux.snapshot().map(()=>-1),
     flux.snapshot().map(()=>Infinity),[0,0,0,1,2,1,0,0,936,433]]){
  const v=json(old);v[3][17]=slot;
  assert(!orbit.read(v));assert.deepEqual(json(orbit.snapshot()),old);assert(orbit.read(old))
 }
}
for(const hz of [30,60,120]){
 // A plain sweep still clears each portal. The first dash is optional.
 for(const both of [false,true]){
  begin(81);launch(0);
  at(w.view(),hz,p,false,both);
  const z=w.view();const target=foe(z.tx,z.ty);
  foes=[target];at(z,hz,p,false,true);assert(!w.alert);
  assert.equal(orbit.snapshot()[5],+both);assert.equal(flux.snapshot()[3],1);
  assert(target.hp<=(both?6:8));verify()
 }
 for(const pressed of [true,false]){
  begin(82);launch(0);const z=w.view();
  const front=foe(z.x+13,z.y),next=foe(z.x+165,z.y),far=foe(900,335);
  foes=[front,next,far];fire=pressed;
  at(z,hz,p,false,true);assert(!w.alert);
  assert.equal(orbit.snapshot()[5],+!pressed);assert.equal(flux.snapshot()[3],2);
  assert(front.hp<=6&&next.hp<=6);assert(far.hp>=8);fire=false;verify()
 }
 for(const blue of [true,false]){
  begin(84);launch(0);const start=w.view();
  at(start,hz,p,true);const end=blue?w.view().express:w.view();
  const aligned=foe(end.x,end.y),other=foe(96,402);
  foes=[aligned,other];at(end,hz,p,false,blue);
  assert(!w.alert);assert.equal(orbit.snapshot()[5],+blue);assert.equal(flux.snapshot()[3],4);
  assert.equal(aligned.hp,blue?6:7);assert.equal(other.hp,9);verify()
 }
 begin(86);launch(0);at(w.view(),hz);
 const hunter=foe(150,30);hunter.special='L';hunter.aimTarget=p;hunter.aim=1;hunter.aimPlayer=true;
 hunter.lock={x:p.x,y:p.y};const cannon=foe(35,30);cannon.lock={x:base.x,y:base.y};
 foes=[cannon,hunter];frame(hz);assert.equal(hunter.aim,0);assert(!hunter.lock&&cannon.lock);
 assert.equal(flux.snapshot()[7],1);
 shots=[{x:p.x,y:p.y,remote:false,team:'player',life:2.18}];frame(hz);
 assert.equal(flux.snapshot()[7],0);const hp=hunter.hp;frame(hz);assert.equal(hunter.hp,hp);
 verify();frame(hz,4*hz);assert(!flux.snapshot()[6]);
 begin(88);
 for(let slot=0;slot<2;slot++){
  launch(slot);for(let j=0;j<2;j++){const z=w.view();at(z,hz,p,z.action==='fly')}
  assert(!w.alert);assert.equal(flux.snapshot()[3],slot===0?0:7);verify()
 }
 begin(88);kills=spawned=35;
 for(const o of missionObjects)if(o.opens<=7)o.done=true;
 assert(spawn(468));const stone=w.view();assert(stone.charged&&!stone.hot);
 time=stone.start+1.61;assert(w.view().hot);
 const gun=foe(122,71);gun.lock={x:base.x,y:base.y};foes=[gun];at(w.view(),hz,p,false,true);
 assert(!w.alert);assert(gun.hp<9&&!gun.lock);assert(base.shield>=2);verify()
}
console.log('PASS 30/60/120 Hz double-gate mastery, comet spatial chain and ceasefire, prism shots, stealth, burst, orbit and charged meteor');
for(const compact of [true,false])for(const n of [81,82,84,86,88]){
 begin(n,true);launch(0,ally);
 for(let i=0;i<3&&w.alert;i++){
  const z=w.view();at(z.express||z,60,ally,z.action==='fly',true)
 }
 const old=json(orbit.snapshot());
 const packet=json(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started);assert.deepEqual(json(orbit.snapshot()),old);
 verify()
}
console.log('PASS bounded visual state, invalid snapshot recovery and ten guest transfers');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
