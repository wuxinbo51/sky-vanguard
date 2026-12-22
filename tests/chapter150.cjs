// Run with Node and @napi-rs/canvas. Optional argument: mobile-offline/index.html.
const checks=String.raw`
sound=musicOn=false
function loadCity(n,online=false){
 level=n;state='play';coopMode=online;link=online?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999
}
for(let n=1;n<=10;n++){
 for(const online of [false,true]){
  loadCity(n,online);
  for(const o of [...piloting(),...targets(),...missionObjects,...(n===1?prisms:n===2?arches:[])])assert(!walls.some(w=>rect(o.x,o.y,o.r||14,w)),n+' overlap '+o.x+','+o.y)
  const sites=n===2?arches:n===1?prisms:missionObjects;
  let checked=new Set(),pending=[[Math.floor(p.x/36),Math.floor(p.y/36)]];
  while(pending.length){
   const [x,y]=pending.shift(),id=y*26+x;
   if(x<0||x>25||y<0||y>11||checked.has(id)||!navSafe({r:13},x*36+18,y*36+18))continue;
   checked.add(id);pending.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])
  }
  for(const o of sites)assert([...checked].some(i=>Math.hypot(i%26*36+18-o.x,Math.floor(i/26)*36+18-o.y)<34),'unreachable '+n+':'+o.i)
  draw();
 }
}
loadCity(1);
shoot(p,'player');for(let i=0;i<15;i++)step(.016);
assert(city.taken===1&&p.splitUntil>time);shots=[];shoot(p,'player');assert.equal(shots.length,3);time+=5;shots=[];shoot(p,'player');assert.equal(shots.length,1)
loadCity(2,true);Object.assign(ally,arches[0]);cityTick(.01);assert.equal(ally.x,arches[1].x);time=2;cityTick(.01);assert.equal(ally.x,arches[1].x);ally.y=235;cityTick(.01);ally.y=288;cityTick(.01);assert.equal(ally.x,arches[0].x)
loadCity(3);spawn(144);foes[0].hp=1;Object.assign(p,skyKeys[0],{alt:1});cityTick(.01);assert.equal(kills,1);assert(p.quickLand);assert.equal(city.taken,1);spawn(144);cityTick(.01);assert.equal(kills,1);
loadCity(4);walls=[{x:240,y:110,k:'m',hp:2}];spawn(200);Object.assign(foes[0],{y:45,hp:2,shield:0,cd:99});const b={x:233,y:126,team:'player',alt:0,r:4,vx:475,vy:0,bounce:2,life:2};shots=[b];step(.016);assert(b.reflected&&b.vy<0&&b.vx<0);assert(arcLines.length);
function leader(n){loadCity(n);kills=spawned=N-1;assert(spawn());const e=foes[0];assert(e.ace);time=1;e.nextCity=.1;assert(cityBoss(e,.016));return e}
let boss=leader(5);assert(boss.runAt);assert.equal(boss.x,468);time=boss.runAt;for(let i=0;i<150&&boss.runAt;i++)cityBoss(boss,.016);assert(boss.aceRecover>2&&navSafe(boss,boss.x,boss.y));assert.equal(p.hp,4);
loadCity(6);let obj=missionObjects[0];Object.assign(p,{x:obj.x,y:obj.y});updateObjectives(2);assert(obj.done);spawn(270);foes[0].y=145;cityTick(.02);assert(shots.some(b=>b.team==='turret'))
loadCity(7);assert(!taskReady(missionObjects[1]));kills=15;for(const o of missionObjects.slice(0,3)){Object.assign(p,{x:o.x,y:o.y});cityTick(.01);receiveCargo()}
assert.equal(city.tow,6);p.x=base.x-52;p.y=base.y;receiveCargo();
assert.equal(city.tow,0);assert.equal(cargo,null);assert(!objectiveDone());
kills=39;assert(!taskReady(missionObjects[3]));kills=40;assert(taskReady(missionObjects[3]));
p.x=missionObjects[3].x;p.y=missionObjects[3].y;receiveCargo();
p.x=base.x-52;p.y=base.y;receiveCargo();assert(objectiveDone()&&city.fleet>time&&p.splitUntil>time);
loadCity(8);p.x=base.x-62;p.y=base.y;dash();cityTick(.01);advanceConvoy(.1);assert(city.rail>0&&base.y<384&&base.shield>0)
loadCity(9);obj=missionObjects[0];time=5;Object.assign(p,{x:obj.x,y:obj.y});cityTick(.01);assert(strike);p.alt=1;time+=2;cityTick(.01);assert(obj.done);assert.equal(p.hp,4);
for(let how of ['hit','safe','fly','dash']){
 boss=leader(10);obj=missionObjects[0];Object.assign(p,{x:obj.x,y:obj.y,boost:how==='dash'?.1:0,alt:how==='fly'?1:0});obj.done=how==='safe';
 time=boss.surgeAt+d(p,boss)/boss.surgeSpeed;cityBoss(boss,.016);cityBoss(boss,.016);assert.equal(p.hp,how==='hit'?3:4);time+=4;cityBoss(boss,.016);assert(boss.aceRecover>1)
}
for(let n=1;n<=10;n++){
 loadCity(n,true);if(n===5||n===10){spawned=N-1;spawn(468);time=1;foes[0].nextCity=.2;cityBoss(foes[0],.01)}
 city.taken=1;city.tow=2;city.rail=1.2;
 const data=JSON.parse(JSON.stringify(linkSnapshot()));link=mock('guest');link.connected=true;applyLinkSnapshot(link,data);
 assert(link.started&&city.taken===1&&city.tow===2&&city.rail===1.2);if(n===5)assert(foes[0].runAt);if(n===10)assert(foes[0].surgeAt);draw()
}
// Chapter pacing and supplies. Test each reward without changing a saved campaign.
for(let n=1;n<=10;n++){
 loadCity(n);
 assert.equal(cityOrders[n].length,waveCount())
 for(const [step,k] of [4,11,18].entries()){
  kills=k;rankUp();assert.equal(p.tier,step+1)
  shots=[];for(let i=0;i<3;i++)shoot(p,'player')
  assert.equal(shots.length,step+3)
 }
 for(const k of [6,13,21,26,32].filter(k=>k<N-1)){
  city.drop=null;kills=k;rankUp();assert(city.drop,'pickup '+n+' '+k)
  assert(navSafe(p,city.drop.x,city.drop.y))
  draw()
 }
}
loadCity(2);assert(!p.tier)
for(let i=0;i<5;i++){
 placeReward(i,false);const o=city.drop
 Object.assign(p,{x:o.x,y:o.y});tickGrowth();assert(!city.drop)
 if(i===0)assert(p.rapid>0)
 if(i===1)assert(city.slow>time)
 if(i===2){assert(city.fleet>time);drawGrowth()}
 if(i===3){p.hp=2;p.energy=0;healPlane('keyboard');assert.equal(p.hp,4);assert.equal(p.energy,0)}
 if(i===4)assert(targets().every(o=>o.shield>=8))
}
time+=9;assert(!stormFree())
loadCity(3);Object.assign(p,skyKeys[0],{alt:1});cityTick(.01);Object.assign(p,skyKeys[1]);cityTick(.01);assert(p.splitUntil>time)
loadCity(6);assert(!cityActive(missionObjects[1]));kills=15;assert(cityActive(missionObjects[1]))
loadCity(8);base.y=303;p.x=base.x-52;p.y=303;spawn(144);foes[0].hp=1;dash();cityTick(.01);assert.equal(kills,1)
loadCity(9)
for(const [i,k] of [0,20,40].entries()){
 const o=missionObjects[i]
 if(k){kills=k-1;assert(!taskReady(o));kills=k}
 assert(taskReady(o));assert.equal(missionObjects.filter(taskReady).length,1)
 completeObject(o)
}
assert(objectiveDone()&&p.splitUntil>time)
loadCity(10,true);spawned=kills=N-1;spawn();for(const o of missionObjects)o.done=true
const mainBoss=foes[0];mainBoss.hp=16;scrambleGuard(mainBoss);assert.equal(city.screen.units.length,2)
for(const u of city.screen.units)damageGuard(u,3)
assert(!city.screen&&mainBoss.aceRecover>0)
mainBoss.hp=8;scrambleGuard(mainBoss);assert(city.screen);draw()
placeReward(3,true);ally.tier=3;city.storm=7
const sync=JSON.parse(JSON.stringify(linkSnapshot()))
time=0;link=mock('guest');link.connected=true;applyLinkSnapshot(link,sync);
assert(city.drop&&city.screen&&stormFree()&&p.tier===3);draw()
console.log('Ten stage schedules, fire tiers, drops, guard breaks and multiplayer snapshot OK')
// Combat paths, rewards, missed windows, chain cooldown, guest presentation.
for(let k=0;k<5;k++){
 loadCity(k+1);chooseWing();const prev=city.school;
 loadCity(k+1);chooseWing();assert.notEqual(prev,city.school)
 city.school=k;p.tier=3;spawn(300);spawn(390);let [a,b]=foes;
 Object.assign(a,{hp:0,shield:0});Object.assign(b,{hp:3,shield:0});
 wingHit(a,{team:'player'});resolvePulses();
 if(k<2)assert.equal(b.hp,2);
 if(k===2){shoot(p,'player');assert(shots.some(s=>s.turn))}
 if(k===3)assert(b.frozen>1)
 if(k===4){shots=[{x:base.x,y:base.y,team:'enemy',life:1,vx:10,vy:100}];catchFire();assert(shots[1].turn&&shots[0].life===0)}
}
for(let k=0;k<6;k++){
 loadCity(3);spawn(468);chooseWing();city.route=k;kills=7;tickWing();
 const o=city.op;assert(o&&o.kind===k&&navSafe({r:16},o.x,o.y));draw();
 if([0,3,5].includes(k)){
  const shot={team:'player',x:o.x,y:o.y,r:3};
  const count=o.hp;hitSortie(shot,o.x-30,o.y);hitSortie(shot,o.x-30,o.y);
  assert.equal(o.hp,count-1);
  for(let j=1;j<count;j++)hitSortie({...shot,tag:null},o.x-30,o.y)
 }else{
  p.x=o.x;p.y=o.y;if(k===2)dash();
  for(let i=0;i<40;i++){time+=.032;tickWing()}
 }
 assert(!city.op&&score>=180);
 assert([p.splitUntil>time,city.fleet>time,p.rapid>0,base.shield>0,stormFree(),foes[0].frozen>0][k])
}
loadCity(2,true);spawn(144);kills=7;ally.energy=20;p.energy=10;tickWing();
assert(ally.driveUntil>time&&ally.energy===8&&p.rapid>0&&p.energy===10)
assert(city.op);time=12;tickWing();assert(!city.op&&state==='play');
for(let j=1;j<=3;j++){
 p.boost=0;p.dash=0;shots=[{team:'enemy',x:p.x+30,y:p.y,life:1,r:3,alt:0,vx:-210,vy:0}];dash();catchFire();catchFire()
 assert.equal(p.combo,j);assert(p.dash<1&&city.slow>time&&shots.length===j+2);time+=1
}
kills=17;tickWing();seeker(ally,1);
const update160=JSON.parse(JSON.stringify(linkSnapshot()))
link=mock('guest');link.connected=true;applyLinkSnapshot(link,update160)
assert(link.started&&city.op&&shots.some(b=>b.turn));draw()
boss=leader(5);city.breaks=1;boss.left=0;time=boss.runAt;cityBoss(boss,.016)
assert(boss.returning&&boss.runAt>time);time=boss.runAt;boss.left=0;cityBoss(boss,.016);assert(boss.aceRecover>0)
boss=leader(10);city.breaks=2;time=boss.surgeAt+5;cityBoss(boss,.016);
for(let j=0;j<80&&boss.shift;j++){time+=.016;cityBoss(boss,.016)}
assert(boss.echo&&boss.surgeAt>time)
time=boss.surgeAt+5;cityBoss(boss,.016);assert(boss.aceRecover>2)
console.log('5 paths, 6 event rewards, timeout, energy, 3 counters, guest, ram and echo passed')
// V0.16.1. Use game ticks for movement, direct fixtures for proc boundaries.
{
 const pellet=(x,y,vx=-210)=>({team:'enemy',x,y,r:3,life:1,alt:0,vx,vy:0})
 for(const dt of [.016,.033]){
  for(const sign of [1,-1]){
   loadCity(1);walls=[];Object.assign(p,{x:468,y:216,dir:Math.PI});
   shots=[pellet(p.x+68,p.y+22,sign*210)];dash();step(dt);
   assert.equal(!!p.parried,sign<0)
  }
  loadCity(3);p.x=270;p.y=190;toggle();joy=[1,0];
  for(let i=0;i<2.2/dt;i++)step(dt);
  assert(city.feat===1&&city.stormEnd>time&&city.taken===3)
 }
 loadCity(3);kills=4;spawn(144);Object.assign(p,skyKeys[0],{alt:1});cityTick(.01);
 assert(waveWait>0);Object.assign(p,skyKeys[1]);cityTick(.01);assert(city.stormEnd>time)
 loadCity(1);for(kills=0;kills<=10;kills+=5)unleash(prism());
 assert(city.feat===3);shots=[];shoot(p,'player');assert.equal(shots.length,5);
 spawn(144);markRival();const rival=foes[0];assert(rival.rival);kill(rival,'player');assert(city.hunt===3)
 loadCity(2);for(const arch of arches){Object.assign(p,arch,{portHeld:false});cityPort(p);time+=2}
 assert(city.bridge&&secondary.shield>=6&&base.shield>=6)
 loadCity(4);spawn(220);spawn(305);walls=[];
 for(const e of foes)Object.assign(e,{hp:1,y:140,shield:0,cd:9,frozen:3})
 shots=[{x:206,y:140,vx:475,vy:0,team:'player',alt:0,r:4,bounce:1,reflected:true,life:1}];
 for(let i=0;i<20;i++)step(.016);assert.equal(kills,2);assert.equal(city.feat,2)
 loadCity(5);base.hp=2;lastStand(base.x+24,base.y);assert(base.shield>=3&&p.splitUntil>time)
 const iron=leader(5);iron.x=165;iron.y=45;iron.dir=Math.PI/2;time=iron.runAt;
 const before=walls.length;for(let i=0;i<16&&iron.runAt;i++)cityBoss(iron,.016);
 assert(walls.length<before&&iron.maxHp===22&&iron.hp===iron.maxHp-2&&iron.aceRecover>2)
 for(let k=0;k<5;k++){
  loadCity(k+1);city.school=k;kills=23;rankUp();assert(city.apex);walls=[];spawn(144);spawn(228);
  const [a,b]=foes;Object.assign(a,{hp:0,shield:0});Object.assign(b,{hp:3,shield:0});
  if(k===2){shoot(p,'player');assert.equal(shots.filter(s=>s.turn).length,4)}
  else if(k===4){shots=[pellet(base.x+32,base.y),pellet(base.x+64,base.y)];catchFire();assert(shots.filter(s=>s.turn).length===2&&base.shield>0)}
  else{wingHit(a,{team:'player'});resolveWaves();assert(b.hp===2);if(k===3)assert(b.frozen>0)}
  draw()
 }
 loadCity(3,true);city.school=2;awaken();featStep();spawn(180);markRival();
 const msg=JSON.parse(JSON.stringify(linkSnapshot()));
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,msg);
 assert(city.apex&&city.fx.length&&city.feat===1&&foes[0].rival);draw()
 loadCity(6);kills=23;rankUp();assert(!city.apex)
 console.log('First five: movement, 5 feats, apex paths, defense, guest mirror, chapter boundary passed')
}

{
 loadCity(5);walls=[];base.hp=2;
 for(let i=0;i<3;i++){
  const s={team:'enemy',x:base.x+9,y:base.y-90,life:1,vx:-210,vy:0,r:3,alt:0};
  shots=[s,{...s,team:'player',x:base.x,vx:475}];interceptShots(.016)
 }
 assert(city.feat===3&&base.shield>0&&city.hunt===1)
 for(let k of [0,1,3]){
  loadCity(1);spawn(270);city.school=k;awaken();const e=foes[0];e.hp=2;
  wingHit(e,{team:'player'});assert(k===3?e.frozen>0:e.hp===1)
 }
 loadCity(1);badges=0;city.feat=3;firstReport(false,true);assert(!badges)
 firstReport(true,false);assert.equal(badges,1);assert($('rMission').textContent.includes('穿门'))
 loadCity(2);firstReport(false,false);assert(!$('rZone').dataset.feat)
 for(let n=1;n<=5;n++){
  loadCity(n);city.feat=feats[n][1];firstReport(true,false)
 }
 assert.equal(badges,31)
}

// Exercise actual wave scheduling, including chapter objectives and final input gating.
for(let n=1;n<=10;n++){
 loadCity(n);spawnCD=.1;escortArrived=true;
 for(const o of missionObjects)o.done=true;
 assert.equal(N,[45, 50, 50, 50, 65, 55, 55, 55, 55, 60][n-1])
 assert.equal(attackPlan.length,waveCount())
 let prizes=0;
 for(let i=0;i<8000&&state==='play';i++){
  step(.032)
  for(const e of foes.slice()){
   assert(Number.isFinite(e.kind)&&Number.isFinite(e.x))
   if(e.bounty)prizes++;
   kill(e,'player')
   if(e.prize==='split')assert(p.splitUntil>time)
  }
 }
 console.log(n,time.toFixed(1),kills,state)
 assert.equal(state,'win');assert.equal(kills,N);assert(prizes>=1)
 assert($('overlay').dataset.wrap);assert(resultLocked())
 const key=$('start');key.contains=t=>t===key
 let blocked=0
 const event={button:0,detail:1,target:key,stopImmediatePropagation(){blocked++},preventDefault(){}}
 inputHooks.pointerdown(event);inputHooks.click(event);assert.equal(blocked,1)
 resultReadyAt=0;delete $('overlay').dataset.wrap
 inputHooks.click(event);assert.equal(blocked,2)
 inputHooks.pointerdown(event);inputHooks.click(event);assert.equal(blocked,2)
 if(n<=5){
  const btn=$('rReplay');btn.contains=t=>t===btn;assert(!btn.hidden)
  const reload={...event,target:btn}
  inputHooks.click(reload);assert.equal(blocked,3)
  inputHooks.pointerdown(reload);inputHooks.click(reload);assert.equal(blocked,3)
  if(n===5)assert.equal(firstKit(),2)
  btn.onclick();assert.equal(level,n);assert.equal(state,'play');assert.equal(kills,0);assert.equal(city.feat,0)
 }
 clearDebrief()
}
console.log('Chapter 1: all 10 skills, routes, boss counters and host/guest transfers OK')

`
const fs=require('fs'),vm=require('vm'),{createCanvas}=require('@napi-rs/canvas'),canvas=createCanvas(1404,648);canvas.getContext('2d').scale(1.5,1.5)
let noop=()=>{},els={},el=id=>els[id]??=new Proxy({style:{setProperty:noop,removeProperty:noop},dataset:{},getContext:()=>canvas.getContext('2d'),classList:{add:noop,toggle:noop,remove:noop},querySelector:el,querySelectorAll:()=>[],getBoundingClientRect:()=>({width:936,height:432,x:0,y:0}),hidden:true,value:'',innerHTML:''},{get:(a,k)=>a[k]??noop})
let inputHooks={}
let ctx={inputHooks,console,URL,URLSearchParams,location:new URL('https://local.invalid/'),performance,navigator:{},localStorage:{getItem:()=>null,setItem:noop},document:{body:el('body'),createElement:el,querySelector:el,getElementById:el,addEventListener:noop,querySelectorAll:()=>[]},setTimeout:noop,setInterval:noop,addEventListener:noop,requestAnimationFrame:noop,clearTimeout:noop,clearInterval:noop,innerWidth:936,innerHeight:432,matchMedia:()=>({matches:false,addEventListener:noop})}
els["#s21horizon"]=createCanvas(1404,648);
ctx.window=ctx
ctx.document.addEventListener=(name,fn,capture)=>{if(capture&&String(fn).includes('freshPress'))inputHooks[name]=fn}
const file=process.argv[2]||require('node:path').resolve(__dirname,'../campaign.html'),path=require('path')
const src=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0]
const {Image,loadImage}=require('@napi-rs/canvas')
ctx.Image=class extends Image{set src(s){super.src=fs.readFileSync(path.join(path.dirname(file),s))}}
Object.assign(ctx,{fs,canvas,assert:require('assert'),delay:()=>new Promise(r=>setTimeout(r,90)),clearInterval:noop,clearTimeout:noop})
ctx.document.createElement=(name)=>name==='canvas'?createCanvas(1,1):el(name)
ctx.matchMedia=()=>({matches:true,addEventListener:noop})
const session=src.match(/const session=({role,code,token:randomHex.*?});/)[1].replace("randomHex()","'test'")
vm.runInNewContext(src.slice(0,src.indexOf('reset();cloudInit()'))+'const mock=(role,code="TEST22")=>('+session+');'+checks+'})();',ctx)
