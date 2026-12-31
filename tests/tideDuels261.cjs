// Exercise the 0.26.1 boss counters with the same arenas and host/guest
// round trip as tideBoss260. No flight sweep or player data needed.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const arenas=fs.readFileSync(path.join(__dirname,'tideBoss260.cjs'),'utf8');
const checks=arenas.slice(arenas.indexOf('sound=musicOn='),arenas.indexOf('for(const hz of [30,60,120])'))+String.raw`
function badState(fromEnd,value){
 const before=copy(data()),frame=before.slice();frame[frame.length-fromEnd]=value;
 assert.equal(bb.read(frame),false);assert.deepEqual(copy(data()),before)
}
function parryRush(hz,extra=0){
 const z=waitBoss(5,hz,extra),hp=p.hp;
 position(p,(z.ax+z.bx)/2,(z.ay+z.by)/2);dash();assert(p.boost>0);
 const q=waitBoss(8,hz,extra);
 assert(q.parry&&!q.brace&&!q.shock);assert.equal(p.hp,hp);return q
}
for(const hz of [30,60,120]){
 for(const host of [false,true]){
  stage(55,host);
  assert(targetShot(waitBoss(3,hz)));
  assert.equal(parryRush(hz).bonus,10);
  badState(8,2);
  if(host)transfer();
  knight(hz,host);position(p,340,241,1);
  const a=waitBoss(3,hz);
  assert(targetShot({x:a.tx,y:a.ty}));
  assert.equal(parryRush(hz).bonus,5);
  assert(!info().extra);assert(!shots.some(q=>q.heavy));
  if(host)transfer();

  const e=stage(55,host),c=waitBoss(5,hz);
  position(p,c.bx,c.by);
  const q=waitBoss(8,hz);
  assert(q.brace&&q.shock&&!q.clean);
  assert(q.shock-time>1.6&&q.shock<q.end);
  badState(6,q.end+.2);
  assert(Number.isFinite(bb.danger(p)));coreHit(e);assert(info().guard-time>.5);
  if(host)transfer();

  const manta=undertow(hz,host);base.hp=3;
  const z=info();assert.equal(z.pearls,2);assert.equal(z.pearlMask,3);
  position(p,z.x,z.y);dash();stepBoss(hz);
  const t=info();assert(t.cascade>0&&t.extra&&!t.pearls);
  assert.equal(t.rx,z.x);assert.equal(t.ry,z.y);
  badState(5,2);badState(4,2);
  sever();assert.equal(info().bonus,15);assert.equal(base.hp,4);
  if(host)transfer();
  else{coreHit(manta);assert.equal(state,'win')}

  undertow(hz,host);sever();
  const second=info();assert(!second.cascade&&second.pearls===2);
  position(p,second.x,second.y);dash();stepBoss(hz);
  assert(info().cascade&&info().bonus===15&&info().chain===2);
  if(host)transfer();
  undertow(hz,host);sever();sever();
  assert(!info().cascade&&info().bonus===10&&info().chain===2);
  // An actual first leak can be undone by spending both pearls. The
  // late counter still earns only one cut. Shielded leaks have no refund.
  for(const shield of [0,5]){
   undertow(hz,host);base.hp=3;base.shield=shield;
   const node=waitBoss(7,hz,1);
   assert.equal(base.hp,shield?3:2);assert.equal(node.rescue,shield?0:1);
   assert(bb.read(copy(data())));
   position(p,node.x,node.y);dash();stepBoss(hz);
   assert.equal(base.hp,3);assert(!info().rescue&&info().cascade);
   assert(info().chain===1&&info().bonus===11);
   if(host)transfer()
  }
 }
 // Travelling through the same gap in formation should credit only one
 // pearl. Flying over the return crest is safe but gives no second pearl.
 {
  const e=stage(60,true);
  position(p,340,231,1);waitBoss(8,hz);
  e.hp=e.maxHp*2/3+1;coreHit(e);
  waitBoss(7,hz);sever();e.hp=e.maxHp/3+1;coreHit(e);
  const a=waitBoss(6,hz);position(p,a.x,165);position(ally,a.x,248);
  const b=waitBoss(6,hz,1);assert.equal(info().pearlMask,1);assert.equal(info().pearls,1);
  position(p,b.x,205,1);position(ally,b.x,278,1);
  const n=waitBoss(7,hz);assert.equal(n.pearlMask,1);assert.equal(n.pearls,1);
  position(ally,n.x,n.y);ally.boost=.16;stepBoss(hz);sever();
  assert(!info().cascade&&info().bonus===10&&info().chain===2);transfer()
 }
 for(const avoid of ['none','alt','boost','outside']){
  const e=stage(55);
  position(p,330,240,1);
  const q=waitBoss(8,hz);assert(q.clean&&q.shock);
  const hp=p.hp;
  position(p,e.x+q.shockR+(avoid==='outside'?.1:0),e.y);
  assert.equal(Number.isFinite(bb.danger(p)),avoid!=='outside');
  if(avoid==='alt')p.alt=1;
  while(info().shock-time>.1)stepBoss(hz);
  if(avoid==='boost')dash();
  while(info().shock)stepBoss(hz);
  for(let i=0;i<10;i++)stepBoss(hz);
  assert.equal(p.hp,hp-+(avoid==='none'))
 }
}
console.log('PASS 55 parry and retaliation, 60 charge, either dash, shot fallback and co-op at 30/60/120 Hz');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname)
