// node tests/finale182.cjs [campaign.html | mobile-offline/index.html]
// Exercise the real last-enemy and co-op result paths on the game's canvas.
const fs=require('fs'),harness=fs.readFileSync(__dirname+'/salute165.cjs','utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;level=1;state='play';reset();worldArt.begin();
(async()=>{
 await endAtlas.decode();
 for(let i=0;i<40&&!worldArt.active;i++)await delay();
 assert(worldArt.active);draw();await delay();
 const el=$('salute'),copy=a=>JSON.parse(JSON.stringify(a));
 el.clientWidth=852;el.clientHeight=393;
 function last(n,host=false,goals=true){
  clearDebrief();level=n;state='play';coopMode=host;link=host?mock('host'):null;
  if(host)Object.assign(link,{started:true,connected:true,round:2});
  reset();time=70;kills=spawned=N-1;
  assert(!lastStrike);assert(!host||!('finalHit' in linkSnapshot()));
  if(goals){for(const o of missionObjects)o.done=true;escortArrived=true}
  assert.equal(objectiveDone(),goals);
  assert(spawn(145));const enemy=foes[0];
  enemy.y=97;enemy.hitDir=-1.1;enemy.hp=0;kill(enemy,'player');
  assert.equal(kills,N);assert.equal(state,goals?'win':'play');
  if(goals){
   assert(salute&&salute.won&&salute.shot);assert.equal(salute.shot[0],145);
   assert.equal(salute.shot[4],-1.1);assert.equal(salute.crowned,n%5===0);
   assert.equal(salute.limit,n===100?3700:n===60||n===70||n===80||n===90?3100:n%5===0?2700:2100);
   assert.equal(salute.lead,n===95?960:n===100?1450:n===40?915:n===45?640:n===50?825:n===55?685:n===65?800:n===75?830:n===80?1120:n===85?890:n===90?1260:n===60||n===70?1280:n%5===0?390:195);
   assert.equal(resultReadyAt,salute.start+salute.limit);
  }
 }
 const sample=ms=>drawSalute(salute.start+ms+.01);
 function checkPaint(){
  const s=salute,t=s.limit,saved=JSON.stringify([progress,score,time,kills]);
  s.quiet=false;draw();sample(0);assert(s.sharp&&!s.plate);
  const a=el.toBuffer('image/png');sample(150);assert(!a.equals(el.toBuffer('image/png')));
  if(level===40){
   sample(735);assert(s.sharp&&!s.plate);
   const dusk=el.toBuffer('image/png');
   sample(912);assert(s.sharp&&!s.plate&&!dusk.equals(el.toBuffer('image/png')));
   sample(944);assert(s.plate&&s.sharp)
  }
  if(level===45||level===50){
   sample(s.lead-4);assert(s.sharp&&!s.plate);
   sample(s.lead+25);assert(s.sharp&&s.plate);
   assert(s.outcome.includes(level===45?'金沙巨蝎':'落日君王'))
  }
  sample(s.lead+185);assert(s.sharp);
  sample(Math.max(level===40?1160:800,s.lead+211));assert(!s.sharp);assert.equal(!!s.plate,s.crowned);
  sample(t-300);assert(!$('overlay').dataset.reveal);
  sample(t-145);assert.equal($('overlay').dataset.reveal,'1');assert(Math.abs(+el.style.opacity-.5)<.01);
  assert.equal(JSON.stringify([progress,score,time,kills]),saved)
 }
 last(1);checkPaint();
 for(let n=5;n<=100;n+=5){
  last(n);assert(aceDown);assert.equal(salute.shot[3],12+worldOf(n));
  assert(!salute.outcome.includes('undefined'));
  if(n===5)assert.equal(salute.outcome,'铁翼 · 首领击破');
  if(n===75||n===80)assert.equal(salute.outcome,(n===75?'磁轨巨钳':'万机时枢')+' · 首领击破');
  if(n===85||n===90)assert.equal(salute.outcome,(n===85?'环刃猎手':'月蚀星君')+' · 首领击破');
  if(n===95)assert.equal(salute.outcome,'曙光使者 · 首领击破');
  if(n===100)assert.equal(salute.outcome,'击败苍穹之主 · 全境通关');
  if([5,10,20,35,40,45,50,55,60,65,70,75,80,85,90,95,100].includes(n))checkPaint()
 }
 console.log('Last-enemy victory, all 20 boss triggers, timers, rendering and unchanged score OK');
 for(const n of [6,8,47,59]){
  last(n,false,false);assert(!salute&&!lastStrike);
  escortArrived=true;for(const o of missionObjects)o.done=true;checkWin();
  assert.equal(state,'win');assert(!salute.shot&&!salute.crowned&&salute.lead===0)
 }
 for(const n of [5,40,45,50,55,60,65,70,75,80,85,90,95,100]){
 last(n);salute.quiet=true;draw();
 for(const [w,h] of [[640,360],[852,393],[956,440],[1024,768]]){
  el.clientWidth=w;el.clientHeight=h;sample(0);
  assert(salute.plate&&!salute.sharp&&!salute.shine);
  const a=el.toBuffer('image/png');sample(1740);assert(a.equals(el.toBuffer('image/png')))
 }
 }
 console.log('Delayed capture/escort, static crest, resize and reduced motion OK');
 for(const n of [1,5,35,40,45,50,55,60,65,70,75,80,85,90,95,100]){
  last(n,true);const shot=copy(salute.shot),snapshot=copy(compactFrame(link,linkSnapshot()));
  assert.deepStrictEqual(copy(snapshot.finalHit),shot);
  for(const hit of [shot,undefined,[145,97,0,78,0],[-10,10,0,1,0]]){
   clearDebrief();state='ready';link=mock('guest');link.connected=true;
   const net={...snapshot,finalHit:hit};
   applyLinkSnapshot(link,copy(net));assert.equal(state,'win');
   assert.equal(salute.crowned,n%5===0);assert.deepStrictEqual(copy(salute.shot),hit===shot?shot:null);
   if(hit===shot)checkPaint();
   const once=salute;
   applyLinkSnapshot(link,copy({...net,seq:net.seq+1}));assert.strictEqual(salute,once)
  }
 }
 assert(!readStrike([NaN,20,1,1,1]));assert(!readStrike([2,1,2]));
 clearDebrief();assert(!salute&&!resultLocked());
 console.log('Packed host/guest win, old clients, invalid coordinates and repeat snapshots OK')
})()
`;
const footer=harness.slice(harness.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
