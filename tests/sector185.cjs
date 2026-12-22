// Focused objective, collision, counterattack and compact-frame regression.
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const setup=harness.slice(harness.indexOf('function loadCity('),harness.indexOf('for(let n=1;n<=10;n++){'));
const checks='sound=musicOn=cloudEnabled=false;'+setup+String.raw`
function mirror(){
 const snapshot=compactFrame(link,linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,JSON.parse(JSON.stringify(snapshot)));
 assert(link.started);draw()
}
// Tower charge and human co-op relay. Never write a save or contact the lobby.
function raidFixture(k){
 loadCity(6,true);time=64;kills=spawned=k;
 for(const o of missionObjects)o.done=true;
 incomingLane=k===45?792:144;
 const other=wingLane();
 assert.equal(other,936-incomingLane);
 assert(spawn(incomingLane)&&spawn(other));incomingLane=null;
 assert.deepEqual(foes.map(e=>e.tower),[0,1]);
 assert(foes[0].jamAt<foes[1].jamAt);
}
for(const hz of [20,30,60]){
 raidFixture(45);
 const x=468,y=20+(198-20)*(792-x)/(792-270);
 assert(navSafe(p,x,y));
 Object.assign(ally,{x,y,alt:1,boost:.2});
 towerTick();assert.equal(foes.length,2);
 ally.alt=0;ally.boost=0;towerTick();assert.equal(foes.length,2);
 Object.assign(ally,{dir:Math.PI/2,y:y-37,boost:.26});
 for(let i=0;i<4&&foes.length;i++){time+=1/hz;steerPilot(ally,1,1/hz);towerTick()}
 assert.equal(kills,47);assert.equal(city.saved,2);assert(base.shield>=3&&city.cross);
 const points=score;towerTick();assert.equal(score,points);
 assert(spawn(468));towerTick();assert(!city.cross);
}
raidFixture(35);
kill(foes[0],'player');towerTick();
assert(city.cross&&foes.length===1);time=foes[0].jamAt;towerTick();
assert(city.muted[1]>time&&city.cross&&objectiveDone());time+=6;towerTick();
assert(!city.cross&&objectiveDone());
raidFixture(45);mirror();assert(foes.every(e=>e.jamAt>time)&&foes[1].tower===1);
loadCity(6);kills=spawned=35;missionObjects[0].done=true;
assert(!doubleRaid(7));spawn(144);spawn(792);assert.equal(foes.filter(e=>e.jamAt).length,1);

function flightFixture(gold){
 loadCity(7,true);time=55;kills=spawned=gold?45:25;
 for(const o of missionObjects.slice(0,gold?4:3))o.done=true;
 assert(spawn(144));foes[0].hp=4;relayTick();
 assert(city.relay&&city.relay.gold===gold);
}
for(const hz of [20,30,60])for(const gold of [false,true])for(const side of [-1,1]){
 flightFixture(gold);
 const before=score;
 for(let i=0;i<3;i++){
  const gate=relayPoint(city.relay,side*(1-i)),pilot=i===1?ally:p;
  assert(navSafe(p,gate.x,gate.y));
  Object.assign(pilot,{x:gate.x,y:gate.y,dash:2});
  relayTick();assert.equal(pilot.dash,0);
  time+=1/hz;
  if(i<2){assert.equal(city.relay.step,i+1);assert.equal(city.relay.dir,-side)}
 }
 assert(!city.relay&&score-before===(gold?300:200)&&foes[0].hp===3);
 assert.equal(!!city.fleet,gold);
 relayTick();assert(!city.relay&&foes[0].hp===3);
}
flightFixture(false);let pt=relayTargets()[1];Object.assign(ally,{x:pt.x,y:pt.y});relayTick();
const gateBefore=relayTargets()[0];mirror();assert.deepEqual(relayTargets()[0],gateBefore);
assert.equal(city.relay.dir,-1);assert.equal(city.relay.step,1);
flightFixture(false);time=city.relay.end;relayTick();assert(!city.relay);relayTick();assert(!city.relay);
assert.equal(escortProgress,0);assert(!missionObjects[3].done);
flightFixture(true);foes=[];for(let i=0;i<3;i++){
 const o=relayTargets()[0];Object.assign(p,{x:o.x,y:o.y});relayTick()
}
assert(city.bolt);assert(spawn(792));foes[0].hp=5;relayTick();assert(!city.bolt&&foes[0].hp===4);
loadCity(7);kills=spawned=25;assert(spawn(144));relayTick();assert(!city.relay);
Object.assign(p,{x:missionObjects[0].x,y:missionObjects[0].y});receiveCargo();relayTick();assert(cargo&&!city.relay);

function bossStage10(){
 loadCity(10,true);kills=spawned=N-1;
 for(const q of missionObjects)q.done=true;
 spawn(468);const e=foes[0];assert(e.ace&&e.hp===33);time=5;return e
}
for(const win of [false,true]){
 loadCity(6,true);time=55;
 for(const o of missionObjects)completeObject(o);
 city.cross=false;kills=spawned=25;assert(spawn(144));const e=foes[0];
 assert(e.jamAt>time&&e.tower===0);
 if(win){
  kill(e,'player');assert(city.hunt===1&&city.cross);spawn(792);
  towerTick();assert(!city.cross&&city.fx.length&&p.rapid>0)
 }else{
  time=e.jamAt+.02;towerTick();assert(city.muted[0]>time&&objectiveDone());mirror();
  assert(city.muted[0]>time&&city.muted[1]===0);time+=6;assert(city.muted[0]<=time)
 }
}
for(let i=0;i<4;i++){
 loadCity(7,true);kills=40;time=50;const box=missionObjects[i];
 Object.assign(ally,{x:box.x,y:box.y});receiveCargo();assert.equal(cargo,box);
 for(let j=1;j<=2;j++){
  const gate=freightGate();assert(gate&&navSafe(ally,gate.x,gate.y));
  Object.assign(ally,gate);tickArc();assert.equal(city.gates,j);assert.equal(ally.dash,0);
  if(j===1){const next=freightGate();assert(d(gate,next)>74)}
 }
 assert(!freightGate()&&city.hunt&&ally.splitUntil>time);
 mirror();assert(carrier()===p&&city.gates===2&&gateUsed&&!freightGate());
}
loadCity(7,true);kills=40;
Object.assign(p,{x:270,y:126});receiveCargo();Object.assign(p,{x:468,y:54});cityTick(.01);
assert(city.tow);p.hp=0;receiveCargo();assert.equal(cargo,null);assert(!city.tow&&!city.gates);
for(const hz of [20,30,60]){
 loadCity(8,true);Object.assign(p,{x:468,y:360});Object.assign(ally,{x:468,y:359});
 for(const [k,stop] of [[0,303],[10,238],[25,194],[40,152],[50,72]]){
  kills=k;Object.assign(p,{x:base.x,y:base.y-34});Object.assign(ally,{x:base.x,y:base.y-40});
  for(let f=0;f<3*hz&&!escortArrived;f++)advanceConvoy(1/hz);
  assert.equal(base.y,stop);assert.equal(escortArrived,k===50)
 }
 Object.assign(p,{x:base.x,y:base.y,dir:0});
 const pos={...p};steerPilot(pos,1,1/hz,walls,[base]);steerPilot(p,1,1/hz);
 assert(p.x>base.x&&Math.abs(pos.x-p.x)<.001);
 mirror();assert(escortArrived&&objectiveDone())
}
for(const hz of [20,30,60]){
 loadCity(9);
 const target=missionObjects[2];time=60;
 for(let i=0;i<10;i++){
  const hp=target.hp;assert(chipCore(target));assert.equal(target.hp,hp-1);
  if(i<9){assert(chipCore(target));assert.equal(target.hp,hp-1)}
  time+=Math.ceil(hz*.41)/hz
 }
 assert.equal(target.hp,3);assert(!chipCore(target))
}
loadCity(9,true);kills=20;missionObjects[0].done=true;const core=missionObjects[1];
Object.assign(ally,{x:core.x,y:core.y});time=4;strikeNext=4;waveWait=2;
cityTick(.01);assert(!strike);waveWait=.52;cityTick(.01);assert(strike&&d(strike,core)<1);
ally.alt=1;time=strike.at+.01;cityTick(.01);
assert(core.done&&city.hunt&&ally.hp===4);mirror();assert(city.feat===1&&missionObjects[1].done);
for(const hz of [20,30,60]){
 loadCity(10,true);kills=35;time=65;practiceTick();const drill=city.practiceAt;
 assert(drill>time);Object.assign(p,{x:468,y:210,alt:1});Object.assign(ally,{x:468,y:213,alt:0});
 while(time<drill+2.8){time+=1/hz;practiceTick()}
 assert(p.drilled&&ally.drilled&&city.hunt&&p.hp===4&&ally.hp===4);
 const boss=bossStage10();
 for(const hp of [22,11]){
  boss.hp=hp;scrambleGuard(boss);assert.equal(city.screen.units.length,2);
  for(const g of city.screen.units.slice())damageGuard(g,3);
  assert(!city.screen&&boss.cells===3&&!boss.entryMove&&boss.aceRecover>0)
 }
 boss.nextCity=time;boss.aceRecover=0;cityBoss(boss,1/hz);assert(boss.surgeAt>time);
 const start={x:boss.x,y:boss.y};let moved=false;
 for(let f=0;f<8*hz&&!boss.echo;f++){
  time+=1/hz;cityBoss(boss,1/hz);
  if(boss.shift)moved=true
 }
 assert(boss.echo&&boss.surgeAt>time+1);if(moved)assert(d(boss,start)>40);
 mirror();assert(foes[0].echo&&foes[0].surgeAt>time&&foes[0].surgeSpeed===338)
}
const b=bossStage10();b.hp=22;scrambleGuard(b);time=city.screen.end+.01;cityBoss(b,.02);
assert(!city.screen&&b.cells===0&&b.entryMove&&shots.some(z=>z.team==='enemy'));
console.log('Sector 6–10: raids, relay routes, train nose, bait, drill, shield, echo, timeouts and host/guest passed');
`;
const footer=harness.slice(harness.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
