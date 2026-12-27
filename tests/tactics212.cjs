// Local-only release checks. Usage: node tests/tactics212.cjs campaign.html
const fs=require('node:fs'),chapter=fs.readFileSync(__dirname+'/chapter150.cjs','utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
function loadTactics(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999;time=7;
}
function duel(n){
 loadTactics(n);kills=spawned=N-1;assert(spawn(468));
 const e=foes[0];assert(e.ace);
 if(n===15||n===20){e.seal=0;e.hp=e.edge;jade.advanceDuel(e)}
 else{e.hp=n===5?11:22;scrambleGuard(e)}
 return e
}
for(const mode of ['solo','ai','host']){
 for(const n of [1,3,4,5,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,30]){
  loadTactics(n,mode);p.energy=20;p.hp=2;healPlane();assert.equal(p.hp,4);
  const reduced=n>=9&&n<=20&&mode!=='host';
  p.hp=1;hud();assert.equal(flightTactics.yieldNow(),reduced?1:2);
  assert($('labelheal').textContent.endsWith(reduced?'+1':'+2'));
  healPlane();assert.equal(p.energy,12);assert.equal(p.hp,reduced?2:3);
  time+=25;assert.equal(flightTactics.yieldNow(),2);
  p.hp=2;healPlane();rewardCounter(p);assert.equal(flightTactics.yieldNow(),2)
 }
 for(const n of [7,8,12,13,15,17]){
  const w=rushWaves[n][0];loadTactics(n,mode);
  const e={};flightTactics.spawnPair(e,w,1);
  assert.equal(!!e.special,mode!=='host');if(mode==='host')assert(!strike);
  base.hp=2;const v={};flightTactics.spawnPair(v,w,1);assert(!v.special)
 }
}
for(const n of [5,10]){
 duel(n);const z=city.batteryLock;assert(z&&z.end-time>=3);
 damageGuard(z.gun,3);time=z.end+.01;flightTactics.tick();assert.equal(base.hp,5);
 duel(n);time=city.batteryLock.end+.02;flightTactics.tick();assert.equal(base.hp,4);
 flightTactics.tick();assert.equal(base.hp,4)
}
for(const hz of [30,60,120])for(const act of ['ignore','fly','dash','shoot']){
 const e=duel(15),z=city.pulse;assert(z&&z.gun!==city.batteryLock.gun);
 const m=z.gun;assert(z.at-time>=1.6);
 p.hp=4;p.inv=0;Object.assign(p,{x:468,y:305});
 if(act==='shoot'){
  for(let i=0;i<2;i++)jade.intercept({x:m.x,y:m.y,team:'player',r:4,alt:0},m.x,m.y+15);
  assert(!city.pulse)
 }
 const end=time+5;
 while(time<end){
  time+=1/hz;base.shield=Math.max(0,base.shield-1/hz);
  if((time-z.at)*z.speed>d(z,p)-40){if(act==='fly')p.alt=1;if(act==='dash')p.boost=.2}
  flightTactics.tick()
 }
 assert.equal(p.hp,act==='ignore'?3:4);assert(!city.pulse);assert.equal(base.hp,4)
}
for(const n of [16,18,20]){
 loadTactics(n);const a=jade.run.ship;
 const impact=escaped=>{
  const m=a.parts[2];m.hp=3;base.shield=0;a.shield=time+30;
  a.alarm={index:2,x:base.x+m.dx+(escaped?80:0),y:350,end:time,side:1};jade.tick(.01)
 };
 jade.run.stats.salvo=3;impact(false);assert.equal(base.hp,5);
 if(n===16){impact(false);assert.equal(base.hp,5)}
 impact(false);assert.equal(base.hp,4);
 impact(true);assert.equal(a.hits,0);assert(base.shield>0);
 impact(false);assert.equal(base.hp,4);
 if(n===20){
  a.parts[0].hp=0;a.course=-1;a.contact=0;a.boostUntil=0;a.next=0;waveWait=0;
  base.x=349;Object.assign(p,{x:685,y:239,alt:0});jade.tick(.01);
  const alarm=a.alarm;assert(alarm&&alarm.end-time>=4);
  for(let i=0;i<150;i++){time+=1/30;jade.tick(1/30)}
  assert(jade.run.stats.evade>=2&&a.parts[0].hp>0)
 }
}
// A late battery can be interrupted during its countdown, even by freeze.
loadTactics(15);kills=spawned=30;assert(spawn(144)&&spawn(792));
const gun=foes[1];assert(gun.ringRaid);time+=.3;tickThreats();assert(city.pulse?.raid);
gun.frozen=2;tickThreats();tickThreats();assert(!city.pulse&&p.hp===4);
loadTactics(20);const ship=jade.run.ship;ship.shield=0;ship.hits=1;ship.next=999;
base.shield=0;jade.tick(.01);assert.equal(base.shield,0);
ship.hits=0;jade.tick(.01);assert(base.shield>0);
const e=duel(20);assert(city.pulse);jade.run.ship.next=0;jade.tick(.01);assert(!jade.run.ship.alarm);
loadTactics(20);assert(!city.pulse&&!city.batteryLock&&!strike);
loadTactics(7);kills=spawned=15;assert(spawn(144)&&spawn(792));assert(strike?.cross);
waveWait=1;time+=2;flightTactics.tick();assert(!strike&&p.hp===4);
console.log('PASS recovery, assist scope, low hull, guard lock, pulse at 30/60/120 Hz, steering with engine down, resets');
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
