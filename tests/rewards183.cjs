// node tests/rewards183.cjs [campaign.html | mobile-offline/index.html]
const fs=require('node:fs'),chapter=fs.readFileSync(__dirname+'/chapter150.cjs','utf8');
const init=chapter.slice(chapter.indexOf('function loadCity('),chapter.indexOf('for(let n=1;n<=10;n++){'));
const checks='sound=musicOn=cloudEnabled=false;'+init+String.raw`
function eventAt(kind,online=false){
 loadCity(3,online);spawn(468);chooseWing();city.route=kind;kills=7;tickWing();
 assert.equal(city.op.kind,kind);return city.op
}
function labels(render){
 const result=[],paint=g.fillText;
 g.fillText=function(label,...args){result.push(label);paint.call(this,label,...args)};
 try{render()}finally{g.fillText=paint}
 return result.join(' ')
}
for(let k=0;k<6;k++){
 const o=eventAt(k),text=labels(drawWing);
 assert(text.includes(['开火','靠近','冲刺','开火','停留','开火'][k]),text);
 if([0,3,5].includes(k)){
  Object.assign(p,{x:o.x,y:o.y,boost:.1});tickWing();assert(city.op);
  assert(text.includes('×'+o.hp));hitSortie({team:'player',x:o.x,y:o.y,r:3},o.x-10,o.y);
  assert(labels(drawWing).includes('×'+o.hp))
 }
}
loadCity(1);assert(labels(drawCity).includes('或低空拾取'));
loadCity(3);Object.assign(p,skyKeys[0]);cityTick(.01);
assert(!city.taken&&labels(drawSkyRoute).includes('飞越'));
p.alt=1;cityTick(.01);assert(ringTarget());
loadCity(12);assert(jade.run&&!missionObjects.length);spawn(468);kill(foes[0],'player');assert.equal(jade.run.weapon.kind,'laser');
loadCity(12,true);assert(!jade.run&&missionObjects.length===3);Object.assign(p,{x:missionObjects[0].x,y:missionObjects[0].y});
tickSkyRings();assert(!p.twinUntil);p.alt=1;tickSkyRings();assert.equal(p.twinUntil,time+4);
{
 const z=eventAt(2,true);
 Object.assign(p,{x:z.x,y:z.y});Object.assign(ally,{x:z.x,y:z.y});
 hitSortie({team:'player',x:z.x,y:z.y,r:3},z.x-10,z.y);tickWing();
 assert(city.op&&skillSignals().some(s=>s.id==='dash'&&s.tone==='pink'));
 ally.boost=.12;tickWing();assert(!city.op&&p.twinUntil>time&&ally.twinUntil>time);
 shots=[];foes=[];shoot(p,'player');assert.equal(shots.length,2);
 assert(shots.every(b=>b.twin&&b.vx===shots[0].vx&&b.vy===shots[0].vy));
 assert(Math.abs(d(shots[0],shots[1])-10)<.01);
 shoot(p,'player');assert.equal(shots.length,3);
 guardBases(8);city.storm=time+7;ally.stormCD=time+.5;
 const packet=JSON.parse(JSON.stringify(compactFrame(link,linkSnapshot())));
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&p.twinUntil>time&&p.stormCD>time&&base.pulseAt===time);
 assert(shots.length===3&&shots.every(b=>b.twin));draw();
}
function pellet(o,dx,extra={}){return {team:'enemy',x:o.x+dx,y:o.y,life:1,alt:0,...extra}}
loadCity(2);spawn(468);const target=foes[0];target.hp=8;
city.drop={type:0};claimPrize(p);assert.equal(target.hp,7);
time+=1.11;tickPrizes();time+=1.11;tickPrizes();assert.equal(target.hp,5);
time+=1.11;tickPrizes();assert.equal(target.hp,5);
shots=[pellet(base,95),pellet(secondary,85),pellet(base,120),pellet(base,50,{heavy:true})];
city.drop={type:4};claimPrize(p);
assert.deepEqual(shots.map(s=>s.life),[0,0,1,1]);assert(targets().every(b=>b.shield===8));
shots=[pellet(p,34),pellet(p,30),pellet(p,18,{heavy:true}),pellet(p,8,{alt:1})];
city.drop={type:3};claimPrize(p);tickPrizes();tickPrizes();
assert.deepEqual(shots.map(s=>s.life),[0,1,1,1]);
time+=.66;tickPrizes();assert.deepEqual(shots.map(s=>s.life),[0,0,1,1]);
time+=7;shots=[pellet(p,22)];tickPrizes();assert(shots[0].life>0);
loadCity(14);applyPower(p,{type:'rapid'});shoot(p,'player');assert(shots.some(b=>b.twin));
time+=5.1;powerTick(p,5.1);shots=[];shoot(p,'player');assert.equal(shots.length,1);assert(!shots[0].twin);
console.log('Action labels, altitude, team dash, twin guns, snapshots, chain strikes, shields and expiry OK')
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
