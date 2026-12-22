// node tests/iron184.cjs [campaign.html | mobile-offline/index.html]
// Focused scenarios. For full, unmodified fights run tests/fiveFlights180.cjs <entry> iron.
const fs=require('node:fs'),chapter=fs.readFileSync(__dirname+'/chapter150.cjs','utf8');
const init=chapter.slice(chapter.indexOf('function loadCity('),chapter.indexOf('for(let n=1;n<=10;n++){'));
const checks='sound=musicOn=cloudEnabled=false;'+init+String.raw`
function iron(online=false){
 loadCity(5,online);kills=spawned=N-1;assert(spawn());const e=foes[0];
 assert(e.ace&&e.hp===22&&e.maxHp===22&&N===65);
 time=2;walls=[];Object.assign(e,{x:468,y:150,dir:Math.PI/2});Object.assign(p,{x:468,y:300});
 return e
}
function shift(e){
 e.hp=12;scrambleGuard(e);assert(!city.screen);
 e.hp=11;e.acePhase=2;scrambleGuard(e);assert.equal(city.screen.units.length,2)
}
for(const hz of [30,60,120]){
 const dt=1/hz,e=iron();
 e.hp=15;cityOpen(e,2.5);updateAce(e,dt);assert(e.bank);
 const pos={x:e.x,y:e.y};
 for(let i=0;i<hz&&e.bank;i++){
  time+=dt;updateAce(e,dt);
  assert(navSafe(e,e.x,e.y)&&!e.runAt&&!e.aim);
  assert(d(pos,e)<=240*dt+.001);Object.assign(pos,{x:e.x,y:e.y})
 }
 assert(!e.bank&&e.banked);
 shift(e);for(const u of city.screen.units.slice())damageGuard(u,3);
 assert(!city.screen&&e.aceRecover===1.55&&!e.entryMove);
 e.hp-=2;
 for(let i=0;i<Math.floor(1.5*hz);i++){
  time+=dt;updateAce(e,dt);
  if(!i)assert(e.bank);
  assert(e.aceRecover>0&&!e.entryMove&&!e.aim&&!e.runAt&&navSafe(e,e.x,e.y))
 }
 for(let i=0;i<hz&&!e.runAt;i++){time+=dt;updateAce(e,dt)}
 assert(e.runAt-time>=1&&e.left<=225&&!e.bank);
 const heading=e.dir;
 p.x+=90;
 for(let i=0;i<hz*.9;i++){time+=dt;updateAce(e,dt);assert.equal(e.dir,heading)}
 for(let i=0;i<hz&&!e.returning;i++){time+=dt;updateAce(e,dt)}
 assert(e.returning&&e.runAt-time>=1&&e.dir!==heading);
 const second=e.dir;p.alt=1;
 for(let i=0;i<hz*3&&e.runAt;i++){time+=dt;updateAce(e,dt);assert.equal(e.dir,second)}
 assert(!e.runAt&&e.aceRecover>1&&p.hp===4)
}
{
 const e=iron();shift(e);time=city.screen.end+.01;
 cityBoss(e,.01);assert(!city.screen&&e.entryMove&&e.bank&&!e.aceRecover);
 for(let i=0;i<75&&!e.runAt;i++){time+=1/60;updateAce(e,1/60)}
 assert(e.runAt>time&&!e.bank);
 // A wall stops the first leg and rewards the player, with no phantom return.
 e.dir=0;e.left=100;walls=[{x:e.x+39,y:e.y-18,k:'b',hp:1}];time=e.runAt;
 for(let i=0;i<8&&e.runAt;i++)cityBoss(e,1/60);
 assert(!e.runAt&&!e.returning&&e.hp===9&&e.aceRecover===3&&p.dash===0);
}
{
 const e=iron();Object.assign(e,{hp:12,runAt:time,dir:0,left:100});
 walls=[{x:e.x+39,y:e.y-18,k:'b',hp:1}];
 for(let i=0;i<8&&e.runAt;i++)cityBoss(e,1/60);
 assert(e.hp===10&&e.acePhase===2&&city.breaks===1&&city.screen);
 for(const u of city.screen.units.slice())damageGuard(u,3);
 scrambleGuard(e);assert(!city.screen&&city.breaks===1)
}
{
 const e=iron(true);shift(e);for(const u of city.screen.units.slice())damageGuard(u,3);
 e.hp-=2;updateAce(e,1/60);assert(e.bank);
 const snap=()=>JSON.parse(JSON.stringify(compactFrame(link,linkSnapshot())));
 const moved=snap();
 for(let i=0;i<150&&!e.runAt;i++){time+=1/60;updateAce(e,1/60)}
 assert(e.runAt&&!e.bank);e.left=0;time=e.runAt;cityBoss(e,.01);assert(e.returning);
 const turn=snap();
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,moved);
 assert(foes[0].banking&&!foes[0].bank&&foes[0].maxHp===22);draw();
 applyLinkSnapshot(link,turn);assert(foes[0].returning&&foes[0].runAt===e.runAt&&!foes[0].banking);draw()
}
console.log('PASS Iron Wing: banks, shield break and timeout, locked lanes, return, crashes, guest snapshots at 30/60/120 Hz movement checks');
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
