// node tests/opening180.cjs [campaign.html|mobile-offline/index.html] [baseline]
// Share the chapter canvas, input hooks and mock network without duplicating a browser.
const fs=require('node:fs'),chapter=fs.readFileSync(__dirname+'/chapter150.cjs','utf8');
const init=chapter.slice(chapter.indexOf('function loadCity('),chapter.indexOf('for(let n=1;n<=10;n++){'));
const checks='sound=musicOn=cloudEnabled=false;const baseline='+(process.argv[3]==='baseline')+';'+init+String.raw`
let rng=18;
Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
{
 loadCity(1,true);
 for(kills=0;kills<=10;kills+=5){time=kills*2;unleash(prism())}
 time+=6.9;shots=[];shoot(p,'player');
 console.log('1 | main guns at +6.9s:',shots.filter(b=>!b.turn).length);
 if(!baseline){
  assert.equal(shots.filter(b=>!b.turn).length,5);assert(ally.splitUntil>time);
  time+=.2;shots=[];shoot(p,'player');assert.equal(shots.filter(b=>!b.turn).length,1);
 }
 loadCity(2,true);Object.assign(p,arches[0]);Object.assign(ally,arches[1]);cityTick(.016)
 console.log('2 | occupied exit. Origin and destination:',p.x,p.y,ally.x,ally.y,city.feat);
 if(!baseline){assert(p.x>W/2&&ally.x<W/2&&city.feat===2);assert(navSafe(p,p.x,p.y));assert(navSafe(ally,ally.x,ally.y))}
}
{
 let hits=0,n=0,groups=[];
 for(const m of [.54,.68,.8,1]){
  let ok=0;
  for(const sign of [1,-1])for(const hz of [30,60])for(const drift of [-10,0,10]){
   loadCity(3);const from=sign>0?0:1;
   Object.assign(p,{x:skyKeys[from].x,y:190});toggle();step(1/hz,false);
   for(let j=0;j<Math.floor(.25*hz);j++)step(1/hz,false);
   const a=drift*Math.PI/180;joy=[sign*m*Math.cos(a),m*Math.sin(a)];
   for(let j=0;j<4*hz&&p.alt&&city.feat===0;j++)step(1/hz,false);
   if(city.feat===1){ok++;hits++}n++
  }
  groups.push(ok)
 }
 console.log('3 | flight matrix:',hits+'/'+n,'by stick travel:',groups.join('/'));
 if(!baseline)assert.equal(hits,n);
}
{
 loadCity(4);walls=[];spawn(155);spawn(258);
 Object.assign(foes[0],{x:160,y:176,hp:1});Object.assign(foes[1],{x:258,y:70,hp:2,shield:2});
 const b={team:'player',life:1,vx:475,vy:0};cityMirror(b,160,220);
 console.log('4 | shield chosen with nearby decoy:',b.vx>1);
 if(!baseline)assert(b.vx>1)
}
{
 loadCity(5);spawnCD=.1;
 const first=[];
 let last=0;
 while(state==='play'&&time<165){
  step(.032,false);
  for(const e of foes.slice()){
   if(!first.length||spawned>last)first.push([spawned,Math.round(time*10)/10]);
   last=spawned;kill(e,'player')
  }
 }
 assert.equal(kills,65);assert.equal(state,'win');
 console.log('5 | spawn clock at 1, 26, 46, 65 (instant kills only):',first.filter(v=>[1,26,46,65].includes(v[0])));
}
if(!baseline){
 // An occupied doorway has a fallback. A sealed one refuses the move.
 loadCity(2);Object.assign(p,arches[0]);spawn(666);
 Object.assign(foes[0],arches[1]);cityPort(p);
 assert(p.x>W/2&&d(p,foes[0])>p.r+foes[0].r&&secondary.shield>0&&base.shield===0);
 assert(gateSign(0)[0].includes('充能'));assert.equal(city.feat,1);
 // Moving back inside the pad during arrival must not cause a delayed bounce.
 time+=.2;cityPort(p);Object.assign(p,arches[1]);cityPort(p);
 time+=1.8;cityPort(p);assert(p.x>W/2);
 Object.assign(p,arches[0],{portHeld:false});cityPort(p);
 assert.equal(city.feat,1);assert(p.x>W/2);
 loadCity(2);Object.assign(p,arches[0]);walls.push({x:648,y:221,k:'s'},{x:648,y:266,k:'s'},{x:648,y:300,k:'s'},{x:648,y:336,k:'s'});
 cityPort(p);assert.equal(p.x,270);assert.equal(city.feat,0);
 loadCity(2);Object.assign(p,arches[0],{alt:1});cityPort(p);assert.equal(p.x,270);
 secondary.hp=1;assert(gateSign(0)[0].includes('救援右城'));
 // Airborne from initial position, not spawned on a ring.
 for(const mode of ['solo','ai','online']){
  loadCity(3,mode==='online');if(mode==='ai'){coopMode=true;reset();clearTouch();spawnCD=999}
  assert(!thumbZone(p,21)&&navSafe(p,p.x,p.y));if(ally)assert(!thumbZone(ally,21)&&navSafe(ally,ally.x,ally.y));
  assert(skillSignals().some(q=>q.id==='height'));
  p.dir=Math.PI/2;assert(!skillSignals().some(q=>q.id==='height'));p.dir=-Math.PI/2;
  toggle();joy=[0,-1];
  for(let i=0;i<39;i++)step(1/60,false);
  assert.equal(city.taken,1);const q={x:p.x,y:p.y};
  joy=[0,0];for(let i=0;i<14;i++)step(1/60,false);
  assert.equal(d(q,p),0);joy=[-.8,0];step(1/60,false);assert(p.x<q.x);
  joy=[0,-1];step(1/60,false);assert(p.y<q.y);
  joy=[.64,.07];
  for(let i=0;i<172&&p.alt;i++)step(1/60,false);
  assert.equal(city.feat,1);assert(!p.alt&&groundSafe(p.x,p.y));
  assert.equal(city.taken,3);assert(!ringTarget());assert.equal(p.flightCD,0);
 }
 loadCity(3);Object.assign(p,{x:270,y:190});toggle();cityTick(.01);toggle();assert(!p.alt&&!p.flightCD);
 time=5.2;signatureTick();assert.equal(city.taken,0);assert(!ringTarget());assert.equal(city.feat,0);
 loadCity(3,true);Object.assign(p,skyKeys[0],{alt:1});cityTick(.01);
 Object.assign(ally,skyKeys[1],{alt:1});cityTick(.01);assert.equal(city.feat,1);assert(ally.splitUntil>time);
 // Compact snapshots are parsed by the real receiver. Check the optional clock and local prediction.
 loadCity(3,true);time=2;Object.assign(ally,skyKeys[1],{alt:1});cityTick(.01);
 const wire=()=>JSON.parse(JSON.stringify(compactFrame(link,linkSnapshot())));
 const data=wire(),bad=wire(),old=wire();
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,data);
 assert.equal(city.ringUntil,7);assert.equal(ringTarget().x,270);draw();
 const ghost={...p},vec={x:-.59,y:-.06};predictedMove(ghost,vec,.016,walls,targets());
 p.dir=Math.atan2(vec.y,vec.x);steerPilot(p,stickSpeed(Math.hypot(vec.x,vec.y)),.016);
 assert(d(p,ghost)<1e-7&&p.x<665);
 bad.ring=9876;applyLinkSnapshot(link,bad);assert(!ringTarget());
 delete old.ring;applyLinkSnapshot(link,old);assert(!ringTarget());
 // Only an unobstructed, reachable shield gets the bonus. Actual fire should follow the preview.
 loadCity(4);walls=[];spawn(110);spawn(240);
 const [near,far]=foes;Object.assign(near,{x:100,y:160,hp:1});Object.assign(far,{x:250,y:90,hp:2,shield:2});
 let src={x:100,y:210};assert.equal(bankTarget(src).e,far);
 assert.equal(bankTarget(src,90).e,near);walls=[{x:170,y:132,k:'s'}];assert.equal(bankTarget(src).e,near);
 walls=[];Object.assign(near,{x:175,y:150});assert.equal(bankTarget(src).e,near);
 loadCity(4);Object.assign(p,{x:350,y:293,dir:-Math.PI/2});spawn(462);
 Object.assign(foes[0],{x:461,y:277,shield:2,hp:2,cd:99,frozen:3});
 shoot(p,'player');for(let i=0;i<35;i++)step(.016,false);
 assert.equal(city.feat,1);assert.equal(kills,1);assert.equal(shieldBreaks,1);
 hud();assert($('objectiveHud').textContent.includes('反弹 1/3'));
 for(const count of [27,42]){loadCity(4);spawned=count;spawn();assert.equal(foes[0].shield,2)}
 // Scouts signal, lock once, collide with level geometry, can be interrupted and leave cover intact.
 for(const k of [25,45]){
  loadCity(5,true);kills=spawned=k;spawn();const scout=foes[0];
  assert(scout.runAt>1&&!scout.ace);
  const dir=scout.dir,wallCount=walls.length,q={x:scout.x,y:scout.y};
  p.x+=64;time=scout.runAt-.05;updateEnemy(scout,.03);assert.equal(d(q,scout),0);assert.equal(scout.dir,dir);
  const n=laneDistance(scout.x,scout.y,Math.cos(dir),Math.sin(dir),scout.r,scout.left,true);
  for(let i=0;i<130&&scout.runAt;i++){time+=.016;updateEnemy(scout,.016)}
  assert(!scout.runAt&&scout.frozen>0&&walls.length===wallCount);
  assert(Math.abs(n-d(q,scout))<=4.1&&navSafe(scout,scout.x,scout.y));
 }
 loadCity(5);kills=spawned=25;spawn();foes[0].frozen=2;updateEnemy(foes[0],.016);assert(!foes[0].runAt);
 for(const avoid of ['none','dash','air']){
  loadCity(5);kills=spawned=25;spawn();walls=[];Object.assign(p,{x:468,y:150,boost:avoid==='dash'?.2:0,alt:avoid==='air'?1:0});
  const s=foes[0];s.dir=Math.PI/2;time=s.runAt;
  for(let i=0;i<18;i++)updateEnemy(s,.03);
  assert.equal(p.hp,avoid==='none'?3:4);
 }
 loadCity(5,true);spawned=kills=25;spawn();const s=wire();link=mock('guest');link.connected=true;applyLinkSnapshot(link,s);
 assert(foes[0].runAt>time&&foes[0].left>0);draw();
 // The shield break promises an open attack. Two hits inside 850 ms must both register.
 loadCity(5);spawned=kills=N-1;spawn();const boss=foes[0];
 Object.assign(boss,{x:468,y:100,hp:9,acePhase:2});
 scrambleGuard(boss);assert(city.screen);
 for(const u of city.screen.units.slice())damageGuard(u,3);
 assert(!city.screen&&boss.aceRecover>1&&!boss.entryMove);
 for(let i=0;i<2;i++){
  shots=[{team:'player',x:468,y:123,r:4,vx:0,vy:-475,alt:0,bounce:2,life:1}];step(.016,false);
 }
 assert.equal(boss.hp,7);assert(boss.aceRecover>1);
 console.log('PASS gates, takeoff, handling, timeout, partner relay, guest prediction, wall & shield, scouts, boss vulnerability');
}
if(!baseline){
 const box=document.getElementById('battleStage');
 box.getBoundingClientRect=()=>({top:18,left:5,right:361});
 f.offsetWidth=100;j.offsetWidth=108;
 for(const rotated of [false,true])for(const w of [568,768,844,932]){
  loadCity(3);const h=box.clientHeight=320;box.clientWidth=w;
  document.getElementById('visibleViewport').dataset.virtualLandscape=rotated?'1':'0';
  const evt=(x,y,id=8)=>({pointerId:id,button:0,preventDefault(){},stopPropagation(){},clientX:rotated?361-y:5+x,clientY:rotated?18+x:18+y});
  const x=box.skyStickX=Math.max(.136*w,.06*w+j.offsetWidth/2),y=.71*h;
  const fly=evt(w-80,150,9);z.onpointerdown(evt(x,y));heightButton.onpointerdown(fly);heightButton.onpointerup(fly);
  z.onpointermove(evt(x,y-54));for(let i=0;i<40;i++)step(1/60,false);
  assert(city.taken===1&&p.alt);z.onpointermove(evt(x+21,y+3));
  for(let i=0;i<165&&p.alt;i++)step(1/60,false);
  z.onpointerup(evt(x+21,y+3));assert(!p.alt&&city.feat===1&&p.flightCD===0);
  assert.equal(shots.filter(b=>b.team==='player').length,0);
  f.onpointerdown(evt(w-90,225,10));step(.016,false);assert(shots.some(b=>b.team==='player'));f.onpointerup(evt(w-90,225,10));assert(!fire);
 }
 const saved={},oldProgress=progress,oldStore=localStorage.setItem;
 localStorage.setItem=(key,value)=>{saved[key]=value};
 progress={unlocked:19,cleared:{1:{score:18000}},coopCleared:{3:{score:22100}},selected:3,failed:{},medals:{}};
 loadCity(3);city.feat=1;kills=N;score=9740;finish(true);
 const save=JSON.parse(saved[CAMPAIGN_KEY]);
 assert.equal(save.unlocked,19);assert.equal(save.selected,4);assert.equal(save.cleared[1].score,18000);
 assert.equal(save.coopCleared[3].score,22100);assert.equal(save.cleared[3].score,9740);assert.equal(+saved[badgeKey]&4,4);
 progress=oldProgress;localStorage.setItem=oldStore;
 console.log('PASS existing solo and AI scores, unlocked stage 19, next stage and medal');
 console.log('PASS 8 portrait-mapped and landscape layouts, two fingers, turn, landing, manual fire');
}
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
