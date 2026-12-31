// Challenge the optional routes at their boundaries, separately from normal
// input sweeps. No network, player profile or score writes.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const w=zenith.works,get=w.view,copy=x=>JSON.parse(JSON.stringify(x));
const log=traceEvent,marks=[];
traceEvent=(type,data)=>{if(type==='zenith_echo')marks.push(data.kind);log(type,data)};
const count=k=>marks.filter(m=>m===k).length;
const snap=()=>copy(zenith.snapshot());
function check(){
 const old=snap();assert(zenith.read(old));
 const wire=JSON.parse(JSON.stringify(old,(k,q)=>typeof q==='number'?Math.round(q*100)/100:q));
 assert(zenith.read(wire));assert(zenith.read(old));draw();assert.deepEqual(snap(),old)
}
let hz;
function advance(frames=1){for(let i=0;i<frames;i++){time+=1/hz;fieldTick(1/hz)}}
function enter(n,slot,host=false){
 clearDebrief();level=n;state='play';coopMode=host;link=host?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();time=4;spawnCD=999;marks.length=0;
 const o=missionObjects[slot],v=host?ally:p;
 for(const a of missionObjects.slice(0,slot))a.done=true;
 kills=spawned=o.opens*5;assert(taskReady(o));finishTask(o,v);
 const q=get();Object.assign(v,{x:q.x,y:q.y,alt:+(n===92),boost:0});
 advance();assert.equal(get().step,1);check();return v
}
function shot(v,sign=1,flags={}){
 const a=angle(v,get());
 return w.intercept({x:v.x+sign*14*Math.cos(a),y:v.y+sign*14*Math.sin(a),
  team:'player',r:4,life:1,remote:v===ally,...flags},v.x,v.y)
}
function rewards(){
 assert(!w.alert);assert.equal(snap()[5],0);
 const e={x:460,y:78,hp:9,shield:0};foes=[e];
 p.boost=0;if(ally)ally.boost=0;
 advance(hz);check();assert.equal(e.hp,8);advance(hz);assert.equal(e.hp,8)
}
for(hz of [30,60,120])for(const host of [true,false]){
 for(let slot=0;slot<4;slot++){
  let v=enter(92,slot,host);
  advance(Math.ceil(hz*.24));const q=get().falcon;assert(q.armed);check();
  Object.assign(v,{x:q.x,y:q.y,boost:.22,alt:0});advance();assert(w.alert);
  Object.assign(v,{alt:1,boost:0});advance();assert(w.alert);
  v.boost=.19;advance();assert.equal(count('sky_duel'),1);rewards();
  v=enter(96,slot,host);
  for(let i=1;i<=2;i++){
   const bell=get().beat;assert.equal(get().step,i);assert(!bell.open);assert(!shot(v));
   advance(Math.round(hz*bell.period));assert(get().beat.open);check();
   assert(!shot(v,-1));
   for(const flags of [{team:'enemy'},{heavy:1},{life:0},{alt:1}])assert(!shot(v,1,flags));
   const old=v.x;v.x+=52;assert(!shot(v));v.x=old;
   v.alt=1;assert(!shot(v));v.alt=0;
   assert(shot(v));assert.equal(count('downbeat'),i)
  }
  rewards();
  v=enter(98,slot,host);
  advance(Math.floor(hz*.33));assert(get().lens>0&&get().lens<.5);
  const old=v.x;v.x+=52;advance();assert.equal(get().lens,0);v.x=old;
  advance(hz/2);check();assert.equal(get().lens,.5);assert.equal(count('focus'),1);
  if(host)link.input={fire:true};else fire=true;
  advance(4);assert.equal(get().lens,.5);assert(!shot(v,-1));assert(shot(v));
  assert.equal(count('prism'),1);rewards()
 }
 const v=enter(92,1,host);advance(hz);assert(!get().falcon&&w.alert);
 Object.assign(v,{x:get().x,y:get().y,alt:0});advance();assert(!w.alert);assert.equal(count('sky_duel'),0);
 const u=enter(96,2,host);advance(Math.floor(hz*1.32));
 assert(get().beat.ended);assert(!shot(u));assert(w.alert);
 enter(98,2,host);advance(hz);assert.equal(get().lens,.5);
 advance(3*hz);assert(!w.alert);check()
}
console.log('PASS normal and co-op air intercepts, on-beat shots, lens charge, missed opportunities and delayed attacks at 30/60/120 Hz');
hz=60;
for(const compact of [true,false])for(const n of [92,96,98]){
 enter(n,3,true);advance(n===92?13:n===96?34:29);check();
 const old=snap(),marker=copy(get()),packet=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started);assert.deepEqual(snap(),old);assert.deepEqual(copy(get()),marker);check();
 for(const x of n===98?[.51,-.05,NaN]:[.15,.5,Infinity]){
  const bad=copy(old);bad[3][bad[3].length-1]=x;
  assert(!zenith.read(bad));assert.deepEqual(snap(),old);assert(zenith.read(old))
 }
}
console.log('PASS raw and compact packets for red falcon, beat and lens, rejected corrupt charge');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);

// Optional full-input reproducer: node tests/zenithSkill303.cjs campaign.html --fly
// Eight starts per mode and stage. Use only real input functions in this run.
if(process.argv.includes('--fly')){
 const {pilotSource}=require('./zenithFlights300.cjs');
 const file=process.argv[2],html=fs.readFileSync(file,'utf8');
 function exercise(){
  sound=musicOn=cloudEnabled=false;
  const original=traceEvent;
  let tally;
  traceEvent=(type,data)=>{
   if(type==='zenith_echo')tally[data.kind]=(tally[data.kind]||0)+1;
   original(type,data)
  };
  function maneuver(){
   const q=zenith.works.view();
   if(p.hp<=0||!q)return false;
   if(q.falcon&&p.alt){
    const a=angle(p,q.falcon);
    joy=[Math.cos(a),Math.sin(a)];fire=false;dragAngle=null;
    if(p.dash<=0&&!p.boost&&d(p,q.falcon)<145)dash();
    return true
   }
   if(q.mirror||q.beat&&time-q.start<q.beat.period*2+.05){
    const h=q.mirror||q.beat.home,a=angle(p,h);if(p.alt)toggle();
    joy=d(p,h)>19?[Math.cos(a)*.7,Math.sin(a)*.7]:[0,0];
    fire=q.mirror?q.lens>=.5:q.beat.open;dragAngle=fire?angle(p,q):null;return true
   }
   return false
  }
  for(const n of [92,96,98]){
   let wins=0;tally={};
   for(let seed=3051;seed<=3058;seed++)for(const ai of [false,true]){
    let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
    level=n;state='play';coopMode=ai;link=null;reset();clearTouch();
    const think=autopilot('read',seed);
    for(let i=0;i<12600&&state==='play';i++){
     if(i%4===0&&!maneuver())think();
     step(1/30,false)
    }
    assert(state==='win'||state==='lost');if(state==='win')wins++
   }
   const key=n===92?'sky_duel':n===96?'downbeat':'prism';
   assert(tally[key]>0&&wins>0,'No completed route for '+n);
   console.log('INPUT',n,'wins',wins,'of 16',tally)
  }
 }
 const run=chapter.slice(chapter.indexOf("const fs=require('fs')"))
  .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
  .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
 new Function('checks','require','process','__dirname',run)(pilotSource(html)+';('+exercise.toString()+')();',require,process,__dirname)
}
