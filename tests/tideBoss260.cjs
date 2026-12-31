// Deterministic boundary and replication tests. Unlike the flight sweep,
// these fixtures stage explicit HP and objective states to isolate mechanics.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const bb=tide.boss, info=bb.view, data=bb.snapshot;
const copy=v=>JSON.parse(JSON.stringify(v));
function position(v,x,y,alt=0){
 Object.assign(v,{x,y,alt,inv:0,boost:0})
}
function stage(n,host=false,locked=false){
 level=n;state='play';coopMode=host;link=host?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999;kills=spawned=N-1;
 if(!locked)missionObjects.forEach(o=>o.done=true);
 assert(spawn(468));position(p,340,300);if(host)position(ally,675,261,1);
 assert(info().e===foes[0]);assert.equal(info().stage,1);
 return foes[0]
}
function stepBoss(hz){
 time+=1/hz;fieldTick(1/hz);
 assert.equal(state,'play','premature result at '+level+'/'+time);
 assert(data().every(Number.isFinite))
}
function waitBoss(mode,hz,extra=0){
 for(let k=0;k<hz*12;k++){
  const v=info();
  if(v.mode===mode&&v.extra===extra)return v;
  stepBoss(hz)
 }
 assert.fail('Missing '+mode+' from '+data())
}
function coreHit(e){
 bb.takeHit(e,{x:e.x,y:e.y,team:'player',vx:0,vy:-424,r:4,remote:!!link})
}
function targetShot(s=info(),team='player',miss=0,reflected=false){
 return bb.intercept({x:s.x+27,y:s.y+miss,r:4,life:.4,vx:447,vy:0,team,remote:!!link,reflected},s.x-39,s.y+miss)
}
function sever(){
 const v=info();assert.equal(v.mode,7);
 assert(!targetShot(v,'enemy'));assert(!targetShot(v,'player',32));
 assert(targetShot(v,'player',0,true));
 assert.equal(info().hits,v.hits-2);
 for(let j=2;j<v.hits;j++)assert(targetShot(v))
}
function transfer(){
 const expected=copy(data());
 const snap=copy(compactFrame(link,linkSnapshot()));
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,snap);
 assert.equal(link.lastSnapshotSeq,snap.seq);
 assert.deepEqual(copy(data()),expected);
 for(const a of [null,[],[1,2],expected.map(()=>NaN),[11,...expected.slice(1)],[-1,...expected.slice(1)]]){
  bb.read(a);assert.deepEqual(copy(data()),expected)
 }
 draw();assert.deepEqual(copy(data()),expected)
}
function knight(hz,host){
 const e=stage(55,host,true);
 waitBoss(2,hz);coreHit(e);assert.equal(e.hp,e.maxHp);
 missionObjects.forEach(o=>o.done=true);
 const a=waitBoss(3,hz);assert(navSafe(p,a.x,a.y));
 assert(!targetShot(a,'player',37));assert(!targetShot(a,'enemy'));
 assert(targetShot(a));assert(!targetShot(a));
 const q=info();assert(q.live&&q.mode===4);
 position(p,(q.ax+q.bx)/2,(q.ay+q.by)/2);
 assert(Number.isFinite(bb.danger(p)));
 p.alt=1;const hp=p.hp;waitBoss(8,hz);
 assert.equal(hp,p.hp);assert(info().bonus>0);
 e.hp=e.maxHp/2+1;coreHit(e);assert.equal(e.acePhase,2);
 return e
}
function undertow(hz,host){
 const e=stage(60,host);
 let a=waitBoss(6,hz);
 position(p,a.x+a.bx,198);
 const hp=p.hp;
 assert.equal(bb.danger(p),Infinity);
 waitBoss(8,hz);assert.equal(p.hp,hp);assert(p.rapid>0);
 e.hp=e.maxHp*2/3+1;coreHit(e);
 a=waitBoss(7,hz);assert(navSafe(p,a.x,a.y));assert.equal(a.stage,2);
 e.hp=e.maxHp/3+1;coreHit(e);assert.equal(e.hp,e.maxHp/3+1);
 sever();assert.equal(info().mode,8);
 coreHit(e);assert.equal(e.acePhase,3);
 const incoming=waitBoss(6,hz);
 position(p,incoming.x,212);
 const echo=waitBoss(6,hz,1);
 assert.equal(echo.side,-incoming.side);position(p,echo.x,212);e.hp=1;coreHit(e);assert.equal(e.hp,1);
 a=waitBoss(7,hz);assert.equal(a.stage,3);assert.equal(p.hp,hp);assert.equal(e.hp,1);
 return e
}
for(const hz of [30,60,120]){
 for(const host of [false,true]){
  const e=knight(hz,host),a=waitBoss(3,hz);
  assert.equal(a.armed,1);
  const gun={x:a.tx,y:a.ty};assert(navSafe(p,gun.x,gun.y));
  assert(!targetShot(gun,'enemy'));assert(!targetShot(gun,'player',28));
  assert(targetShot(gun));assert(!targetShot(gun));assert.equal(info().armed,2);
  for(let k=0;k<Math.floor(hz*.6);k++)stepBoss(hz);
  assert(d(a,info())>20);position(p,info().x,info().y);stepBoss(hz);assert(info().live);
  position(p,635,305);
  const r=waitBoss(8,hz);assert(r.bonus>0&&r.expert===6);
  const hp=e.hp;coreHit(e);assert.equal(e.hp,hp-1-r.bonus);
  if(host)transfer();
  knight(hz,host);position(p,340,241,1);
  waitBoss(4,hz);assert(!info().live);waitBoss(4,hz,1);assert(!info().live);
  waitBoss(8,hz,1);assert.equal(info().bonus,0);assert.equal(shots.filter(q=>q.heavy).length,1);
  for(let k=0;k<hz;k++)stepBoss(hz);
  assert.equal(shots.filter(q=>q.heavy).length,2);
  knight(hz,host);const flank=waitBoss(3,hz);assert(targetShot(flank));
  position(p,flank.tx,flank.ty);p.boost=.14;stepBoss(hz);
  assert.equal(info().armed,2);assert.equal(info().mode,4);
  if(host)transfer();
  const manta=undertow(hz,host);
  base.hp=3;
  const first=info();
  sever();const second=info();
  assert.equal(second.side,-first.side);assert.equal(second.extra,1);
  assert(!targetShot(first));coreHit(manta);assert.equal(manta.hp,1);
  position(p,second.x,second.y);p.boost=.15;stepBoss(hz);
  assert.equal(info().mode,8);assert(info().bonus>0&&info().chain===2);assert.equal(base.hp,4);
  assert(!noteT||!note.includes('再断一链'));
  if(host)transfer();
  else{coreHit(manta);assert.equal(state,'win');assert.equal(kills,N)}
  undertow(hz,host);
  base.hp=4;base.shield=0;
  waitBoss(7,hz,1);assert.equal(base.hp,3);
  if(host)transfer();
  else{sever();assert.equal(info().chain,1);assert.equal(base.hp,3)}
  undertow(hz,host);
  base.hp=1;base.shield=0;
  for(let j=0;j<6*hz&&state==='play';j++){time+=1/hz;fieldTick(1/hz)}
  assert.equal(state,'lost');assert.equal(base.hp,0);assert(bb.read(data()));
 }
 for(const how of ['miss','boost','alt']){
  stage(60);const a=waitBoss(6,hz);position(p,a.x+a.bx+1,196);
  assert(Number.isFinite(bb.danger(p)));
  if(how!=='miss')p[how]=1;
  const hp=p.hp;waitBoss(8,hz);assert.equal(p.hp,hp-(how==='miss'?1:0))
 }
 stage(55);const a=waitBoss(3,hz);position(p,a.x,a.y);
 const hp=p.hp;waitBoss(8,hz);
 assert.equal(p.hp,hp-1);assert(!info().expert&&info().live);
}
console.log('PASS knight and royal manta at 30/60/120 Hz, snare, return, gap edge, double swell, double siphon and compact co-op');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname)
