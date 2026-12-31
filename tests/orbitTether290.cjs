// Companion satellites. Exercise geometry, scoring and shared ownership independently of flight sweeps.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const storage={},copy=o=>JSON.parse(JSON.stringify(o)),fresh=copy(progress);
localStorage.setItem=(k,v)=>storage[k]=JSON.parse(v);
function launch(n,role){
 clearDebrief();level=n;state='play';coopMode=!!role;link=role?mock(role):null;
 if(link)Object.assign(link,{connected:true,started:true,round:1});
 reset();clearTouch();
}
const ribbon=orbit.tether,zero=()=>[0,0,0,0,0,0,0];
function bullet(z,pad=0){
 const {v,x,y}=z,r=Math.hypot(x-v.x,y-v.y);
 return {x:(v.x+x)/2-pad*(y-v.y)/r,y:(v.y+y)/2+pad*(x-v.x)/r,r:3,team:'enemy',life:1,alt:0}
}
function emit(n=1){
 const z=ribbon.view();assert(z);
 shots=Array.from({length:n},()=>bullet(z));
 ribbon.tick(1/60,false)
}
for(const n of [80,85,90,91]){
 launch(n);if(orbit.active){
  ribbon.gain(p);assert.deepEqual(ribbon.snapshot(),zero());assert(!ribbon.read([0,1,3,19,0,0,0]))
 }
 assert(!ribbon.view())
}
for(const hz of [30,60,120])for(const n of [81,82,83,84,86,87,88,89]){
 progress=copy(fresh);progress.medals[80]=['完美通关'];launch(n);time=4;
 assert.deepEqual(ribbon.snapshot(),zero());const before=score;
 ribbon.gain(p);const busy=1/hz;
 for(let j=0;j<hz;j++){time+=busy;ribbon.tick(busy,true)}
 assert(Math.abs(ribbon.view().left-16)<.000001);
 time+=1;
 const z=ribbon.view(),r=Math.hypot(z.v.x-z.x,z.v.y-z.y);
 p.boost=.15;assert(Math.hypot(p.x-ribbon.view().x,p.y-ribbon.view().y)>r+26);p.boost=0;
 shots=[{...bullet(z),heavy:true},{...bullet(z),alt:1},{...bullet(z),team:'player'},
        bullet(z,18.3),bullet(z,17.7)];
 ribbon.tick(busy,false);assert.deepEqual(shots.map(b=>b.life),[1,1,1,1,0]);
 assert.equal(ribbon.count,1);assert.equal(score-before,45);
 ribbon.tick(busy,false);assert.equal(ribbon.count,1);
 time+=16;assert(!ribbon.view());assert.equal(ribbon.count,1);
 ribbon.gain(p);time+=1;emit(2);assert.equal(ribbon.count,3);
 assert.equal(score-before,315);assert(ribbon.earned);
 emit(4);assert.equal(ribbon.count,6);assert(!ribbon.view());assert.equal(score-before,630);
 assert.equal(shots.at(-1).life,1);ribbon.gain(p);assert(!ribbon.view());
 orbit.report(true,true);orbit.report(false,false);assert(!orbit.paired(n));
 orbit.report(true,false);orbit.report(true,false);
 assert(orbit.paired(n)&&!orbit.honored(n)&&!orbit.blue(n));
 assert.deepEqual(storage[CAMPAIGN_KEY].medals[n],['星链猎手']);
 assert.deepEqual(storage[CAMPAIGN_KEY].medals[80],['完美通关']);
}
console.log('PASS all eight stages at 30/60/120 Hz, line bounds, paused clock, reruns, expiry, cap, gold and saves');
for(const compact of [false,true]){
 progress=copy(fresh);launch(84,'host');time=3;ribbon.gain(ally);time+=1;emit(1);
 assert.equal(ribbon.view().v,ally);ally.hp=0;ribbon.tick(.02,false);
 assert.equal(ribbon.view().v,p);emit(2);ally.hp=3;
 const a=copy(orbit.snapshot()),f=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
 launch(84,'guest');ribbon.gain(p);assert(!ribbon.view());
 applyLinkSnapshot(link,f);assert.deepEqual(copy(orbit.snapshot()),a);
 for(const [i,x] of [[0,7],[0,1.5],[1,3],[2,-1],[3,5],[4,NaN],[4,0],[5,W+1],[6,H+1]]){
  const b=copy(a);b[6][i]=x;b[1]=1;
  assert(!orbit.read(b));assert.deepEqual(copy(orbit.snapshot()),a);
  orbit.report(true,false);assert(!orbit.paired(84));assert(orbit.read(a))
 }
 orbit.report(true,false);assert(orbit.paired(84))
}
console.log('PASS host/guest, respawn handoff, raw and compressed frames, invalid data rejection and recovery');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
