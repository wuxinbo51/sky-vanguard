// V0.26.2 boundary tests. Use real arena setup plus explicit positions to
// exercise both pilots at the 55/60 low-HP transitions. Full runs separately.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const arenas=fs.readFileSync(path.join(__dirname,'tideBoss260.cjs'),'utf8');
const checks=arenas.slice(arenas.indexOf('sound=musicOn='),arenas.indexOf('for(const hz of [30,60,120])'))+String.raw`
function valid(){
 const expected=copy(data());
 assert(bb.read(expected),'self-reject '+JSON.stringify(expected));
 assert.deepEqual(copy(data()),expected);
 draw();assert.deepEqual(copy(data()),expected)
}
function forged(i,value){
 const before=copy(data()),bad=copy(before);
 bad[i]=value;assert(!bb.read(bad));assert.deepEqual(copy(data()),before)
}
function waitReady(hz){
 for(let n=0;info().readyIn&&n<2*hz;n++)stepBoss(hz);
 assert.equal(info().readyIn,0)
}
function armThrust(hz,host){
 const e=knight(hz,host),z=waitBoss(3,hz);
 assert(targetShot({x:z.tx,y:z.ty}));assert(targetShot(z));
 position(p,680,302);waitBoss(8,hz);
 e.hp=11;coreHit(e);assert.equal(e.hp,9);
 const a=info();assert(a.last===1&&a.mode===4&&a.armed===1&&a.readyIn>0);
 assert.equal(p.dash,0);assert(navSafe(p,a.tx,a.ty));
 assert(!targetShot({x:a.tx,y:a.ty}));coreHit(e);assert.equal(e.hp,9);
 assert.equal(shots.filter(s=>s.heavy).length,0);return e
}
function choose(hz,host){
 const e=undertow(hz,host);
 sever();sever();e.hp=14;coreHit(e);assert.equal(e.hp,9);
 const z=info();assert.equal(z.mode,9);assert.equal(z.hits,host?3:2);
 assert(z.last===1&&z.fin===0&&!z.pearls&&!z.cascade&&z.readyIn>0);
 assert.equal(p.dash,0);assert(navSafe(p,z.x,z.y));assert(navSafe(p,z.tx,z.ty));
 position(p,z.x,z.y);p.boost=.13;stepBoss(hz);
 coreHit(e);assert.equal(e.hp,9);assert(!targetShot());assert.equal(info().hits,z.hits);
 p.boost=0;position(p,280,270);base.hp=3;base.shield=0;
 return e
}
function finalHit(hz,e){
 const h=e.hp;
 coreHit(e);assert.equal(e.hp,h,'projectile from previous attack skipped finale');
 for(let i=0;i<7*hz&&state==='play';i++){
  if(e.hp>0)coreHit(e);
  if(state==='play')stepBoss(hz)
 }
 assert.equal(state,'win');assert.equal(kills,N);valid()
}
for(const hz of [30,60,120]){
 for(const host of [false,true]){
  for(const route of ['parry','gun','miss']){
   const e=armThrust(hz,host);valid();
   const q=info(),gun={x:q.tx,y:q.ty};
   waitReady(hz);
   if(route==='gun')assert(targetShot(gun));
   if(route==='parry'){
    waitBoss(5,hz);
    const v=host?ally:p;
    position(v,q.ax+.34*(q.bx-q.ax),q.ay+.34*(q.by-q.ay));
    v.boost=.25;
    const hp=v.hp;
    for(let i=0;info().mode===5&&!info().parry&&i<hz;i++)stepBoss(hz);
    const z=info();assert(z.parry&&z.pulse>0);assert.equal(v.hp,hp);
    assert.equal(z.px,v.x);assert.equal(z.py,v.y);valid()
   }
   const a=waitBoss(8,hz);
   assert.equal(a.last,2);assert.equal(a.fin,route==='parry'?2:route==='gun'?1:0);
   assert.equal(shots.filter(s=>s.heavy).length,route==='miss'?1:0);
   if(a.parry)assert.equal(a.bonus,9);
   valid();
   if(host)transfer();
   else if(route!=='miss')finalHit(hz,e);
   else{
    e.hp=6;
    const again=waitBoss(4,hz);assert(again.last===1&&!again.parry&&!again.pulse);assert.equal(e.hp,6)
   }
  }
  for(const route of ['shot','silver','gold','timeout']){
   const e=choose(hz,host),z=info();valid();
   forged(4,-10);forged(5,H+1);forged(11,0);forged(11,4);
   const gap=copy(data());delete gap[29];assert(!bb.read(gap));
   waitReady(hz);assert(info().seconds>=4.90);
   const v=host?ally:p;
   if(route==='shot'){
    assert(!targetShot(z,'enemy'));assert(!targetShot({x:z.tx,y:z.ty}));
    for(let n=0;n<z.hits;n++)assert(targetShot())
   }else if(route!=='timeout'){
    const x=route==='gold'?z.tx:z.x;
    position(v,x+44.1,z.y);v.boost=.24;stepBoss(hz);assert.equal(info().mode,9);
    position(v,x,z.y,1);v.boost=.24;stepBoss(hz);assert.equal(info().mode,9);
    position(v,x+44,z.y);v.boost=.24;stepBoss(hz)
   }else waitBoss(8,hz);
   const a=info();assert(a.last===2&&a.mode===8);
   assert.equal(a.fin,route==='timeout'?0:route==='gold'?2:1);
   assert.equal(base.hp,route==='timeout'?2:3);
   if(a.fin===1)assert(base.shield>4.6);
   if(a.fin===2)assert.equal(a.bonus,9);
   valid();if(host)transfer();else if(route!=='timeout')finalHit(hz,e)
  }
  choose(hz,host);waitReady(hz);
  const c=info();
  position(p,c.tx,c.ty);p.boost=.2;stepBoss(hz);assert.equal(info().fin,2);
  p.boost=0;waitBoss(9,hz);assert.equal(base.hp,2);assert.equal(info().e.hp,9);valid();
  if(host)transfer();
  choose(hz,host);valid();
  if(host)transfer()
 }
 for(const gold of [false,true]){
  choose(hz,true);waitReady(hz);base.hp=1;
  if(gold){const z=info();position(p,z.tx,z.ty);p.boost=.2;stepBoss(hz);p.boost=0}
  for(let i=0;state==='play'&&i<6*hz;i++){time+=1/hz;fieldTick(1/hz)}
  assert.equal(state,'lost');assert.equal(base.hp,0);assert(bb.read(copy(data())))
 }
 choose(hz,true);waitReady(hz);
 const both=info();position(p,both.tx,both.ty);position(ally,both.x,both.y);
 p.boost=ally.boost=.21;stepBoss(hz);assert.equal(info().fin,1);transfer()
}
console.log('PASS 55 last stand and 60 two shrines, residual fire, low dash, return, critical base, simultaneous co-op, packet guards and reconnection at 30/60/120 Hz');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname)
