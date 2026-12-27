// Run with node tests/curve211.cjs campaign.html or mobile-offline/index.html.
// Uses the chapter test's simulated controls, session and drawing surface.
const fs=require('node:fs');
const chapter=fs.readFileSync(__dirname+'/chapter150.cjs','utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
function startCurve(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();
}
for(const mode of ['solo','ai','host'])for(let n=1;n<=100;n++){
 startCurve(n,mode);
 for(let w=0;w<waveCount();w++){
  const old=normalPressure(n,w),now=wavePressure(n,w);
  assert(now.interval>0&&now.cap===old.cap&&now.rest===old.rest);
  if(mode==='host'||!rushWaves[n]||w<2)assert.deepEqual(now,old);
  else if(rushWaves[n].includes(w))assert(now.interval<old.interval);
  base.hp=2;assert.deepEqual(wavePressure(n,w),old);base.hp=5
 }
}
for(const mode of ['solo','ai','host'])for(const n of [2,3,15]){
 const online=mode==='host';
 startCurve(n,mode);walls=[];p.x=10;p.y=410;
 const limit=online?300:n===2?211:n===3?222:240;
 assert.equal(siegeRange(),limit);
 const e={kind:0,role:'raider',r:13,hp:1,x:base.x,y:base.y-limit-10,aim:0,cd:0,think:0,dir:1,side:1};
 foes=[e];updateEnemy(e,1/60);assert(!e.aim);
 e.x=base.x;e.y=base.y-limit+1;updateEnemy(e,1/60);assert.equal(e.aimTarget,base);
 assert(Math.abs(e.aimDuration-(online?.55:n===15?.87:1.01))<1e-6);
 baseHit('enemy',base);assert.equal(base.shield,online?2.2:n===15?3.3:3.8);
 if(n===15){kills=20;assert.equal(siegeRange(),300)}
}
for(const mode of ['solo','ai','host'])for(const n of [7,8,12,13]){
 startCurve(n,mode);
 const w=rushWaves[n][0],e={hp:1,kind:0};
 assignThreat(e,w,3);
 assert.equal(!!e.special,mode!=='host');
 base.hp=2;
 const other={hp:1,kind:0};assignThreat(other,w,3);assert(!other.special)
}
for(const n of [15,20]){
 startCurve(n);spawned=N-1;assert(spawn(468));
 const boss=foes[0];assert(boss.ace);
 const count=n===15?3:4;
 assert.equal(boss.sections,count);
 for(let i=2;i<=count;i++){
  boss.seal=0;boss.hp=boss.edge-1;jade.advanceDuel(boss);
  const [a,b]=boss.wings;
  assert(a.next>time&&b.next>a.next);
  const final=n===20&&i>=3;
  assert(Math.abs(a.next-time-(final?.72:1.1))<1e-6);
  assert(Math.abs(b.next-a.next-(final?1.24:1.55))<1e-6)
 }
}
console.log('PASS campaign pressure, low hull recovery, multiplayer, approach, special and boss timings');
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
