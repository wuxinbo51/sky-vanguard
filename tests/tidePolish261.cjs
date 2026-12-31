// Offline simulation. Confirm ordinary hunt boundaries, optional routes and save safety.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const storage={},copy=v=>JSON.parse(JSON.stringify(v)),fresh=JSON.stringify(progress);
localStorage.setItem=(k,v)=>storage[k]=JSON.parse(v);
function play(n,online=false){
 clearDebrief();level=n;state='play';coopMode=online;link=online?mock('host'):null;
 if(link)Object.assign(link,{connected:true,started:true,round:1});
 reset();clearTouch();spawnCD=999
}
const snap=()=>copy(tide.snapshot());
const approaches={53:2,54:1,56:1,57:2,58:2};
for(const hz of [30,60,120])for(const n of [53,54,56,57,58]){
 for(const route of ['hit','flight','edge','dash','counter']){
  play(n);time=1;p.inv=0;p.hp=4;
  tide.spawn({},approaches[n],0);
  assert(tide.danger(p)>1.7);assert(tide.hint().includes('猎鲨'));
  const move=seconds=>{for(let i=0;i<Math.round(seconds*hz);i++){time+=1/hz;fieldTick(1/hz)}};
  p.x=408;p.y=305;move(.7);
  const f=snap();assert.equal(f[6][2],408);assert.equal(f[6][3],305);
  draw();draw();assert.deepEqual(snap(),f);
  if(route==='flight')p.alt=1;
  if(route==='edge')p.x+=87;
  if(route==='dash')p.boost=.1;
  if(route==='counter')traceEvent(({53:'tide_sonar',54:'tide_feint',56:'tide_bridge',57:'tide_chain',58:'tide_seal'})[n]);
  move(1.3);assert.equal(p.hp,route==='hit'?3:4);assert.equal(snap()[6][1],0);
  assert.equal(tide.danger(p),Infinity);
  if(route==='dash')assert(p.twinUntil>time);
 }
}
for(const n of [53,57]){
 play(n);assert(!tide.medusa.live);traceEvent('wave_clear',{wave:3});
 assert(tide.medusa.live);const n0=snap()[5][0];tide.spawn({},3,0);
 assert.equal(snap()[5][0],n0);assert(tide.medusa.live);
}
console.log('PASS pursuit tracking and freeze, rim, counters, shot alternatives, read-only draw and task/mine timing at 30/60/120 Hz');
for(let n=51;n<=60;n++){
 const [desc,need,trigger,kind]=tide.diamond(n);assert(desc&&trigger);
 const feed=()=>{for(let i=0;i<need+1;i++)traceEvent(trigger,{kind:n===56?kind[i]:kind})};
 progress=JSON.parse(fresh);progress.medals[50]=['双日归寂'];play(n);
 if(kind!==undefined){traceEvent(trigger,{kind:'wrong'});assert(!tide.ready());assert.equal(snap()[6][0],0)}
 feed();assert(tide.ready());assert.equal(snap()[6][0],need);
 tide.report(true,true);tide.report(false,false);assert(!tide.blue(n));
 play(n);assert(!tide.ready());feed();const before=score;tide.report(true,false);
 assert.equal(before,score);assert(tide.blue(n));const once=JSON.stringify(progress.medals);
 tide.report(true,false);assert.equal(once,JSON.stringify(progress.medals));
 assert.equal(JSON.stringify(storage[CAMPAIGN_KEY].medals),once);assert.equal(progress.medals[50][0],'双日归寂');
 for(const compact of [false,true]){
  progress=JSON.parse(fresh);play(n,true);feed();
  if(approaches[n]){time=7;tide.spawn({},approaches[n],0)}
  const expected=snap(),packet=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
  play(n,true);link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
  assert.deepEqual(snap(),expected);assert(tide.ready());
  for(const bad of [[need+1,0,0,0,0],[.5,0,0,0,0],[0,0,12,0,0],[0,4,W+1,20,1],[0,0,0,0,-1],[],null]){
   const broken=copy(expected);broken[6]=bad;tide.read(broken);
   assert(!tide.ready());tide.report(true,false);assert(!tide.blue(n));
   assert.deepEqual(snap(),expected)
  }
  tide.read(expected);tide.report(true,false);assert(tide.blue(n));
  play(n,true);link=mock('guest');link.connected=true;feed();assert(!tide.ready())
 }
}
console.log('PASS 10 optional challenges, wrong route, pause, loss, capped counters, retries, preservation, 20 raw/compact remote frames and malformed data');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
