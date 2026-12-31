// Reproducible timing and network fixtures for the two bosses and the rehearsal.
// Continuous player-input coverage is separate in masteryPilot251 and sandFlights250.
const fs=require('node:fs'),path=require('node:path');
const foundation=fs.readFileSync(path.join(__dirname,'sand250.cjs'),'utf8');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const src=fs.readFileSync(process.argv[2]||'campaign.html','utf8');
const fields=src.slice(src.indexOf('const dunes=')).match(/const keys=\[([^\]]+)\]/)[1].replaceAll("'","").split(',');
const checks=foundation.slice(foundation.indexOf('sound=music'),foundation.indexOf('function paths()'))+
'const fields='+JSON.stringify(fields)+';'+String.raw`
const at=key=>{assert(fields.includes(key));return snap()[fields.indexOf(key)]};
function packet(extra){
 const expected=json(snap());
 const raw=json(compactFrame(link,linkSnapshot()));
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,raw);
 assert.equal(sessionSeq(),raw.seq);
 assert.deepEqual(json(snap()),expected,extra);
 function sessionSeq(){return link.lastSnapshotSeq}
}
function scorpion(hz,mode){
 const e=boss(45,mode);reach(2,hz);
 place(p,{x:at('x'),y:at('y')});tick(1,hz);p.alt=1;
 reach(7,hz);p.alt=0;e.hp=e.maxHp/2+1;seek(e);
 assert.equal(e.acePhase,2);assert.equal(at('shift'),time);
 reach(2,hz);place(p,{x:at('x'),y:at('y')});tick(1,hz);p.alt=1;
 reach(4,hz);p.alt=0;assert.equal(at('pin'),1);return e
}
function cut(side,team){
 const x=at('ax')+side*55,y=at('ay')+12;
 const b={team,x:x+40,y,life:1,r:4,vx:340,vy:0,remote:link?.started};
 return dunes.intercept(b,x-40,y)
}
function core(){
 const n=at('hits');assert(n>0&&n<6);
 for(let i=0;i<n;i++)assert(shot(p,snap(),!!link?.started))
}
function eclipse(hz,mode){
 const e=boss(50,mode);reach(5,hz);
 for(const v of piloting())v.alt=1;
 reach(7,hz);e.hp=e.maxHp*2/3+1;seek(e);assert.equal(at('stage'),2);
 reach(6,hz);for(const v of piloting())v.alt=0;
 return e
}
for(const hz of [30,60,120]){
 for(const mode of ['solo','host']){
  const e=scorpion(hz,mode),side=Math.sign(at('edge'));
  assert.notEqual(side,0);
  assert(!cut(-side,'player'));assert(!cut(side,'enemy'));
  assert(cut(side,'player'));assert(!cut(side,'player'));
  assert.equal(at('mode'),7);assert.equal(at('cut'),1);assert.equal(at('bonus'),7);
  const old=e.hp;seek(e);assert.equal(old-e.hp,8);
  tick(Math.ceil(.27*hz),hz);seek(e);assert.equal(old-e.hp,9);
  if(mode==='host')packet('broken joint');
  for(const frac of [.1,.48,.76]){
   const king=eclipse(hz,mode);
   tick(Math.round((at('end')-at('start'))*hz*frac),hz);
   const inside=frac===.48;
   core();assert.equal(at('mode'),7);
   assert.equal(at('prism'),+inside);assert.equal(at('bonus'),inside?6:4);
   const hp=king.hp;seek(king);assert.equal(hp-king.hp,inside?7:5);
   if(!inside)continue;
   tick(Math.ceil(.26*hz),hz);king.hp=king.maxHp/3+1;seek(king);
   assert.equal(at('stage'),3);king.hp=22;
   reach(5,hz);for(const v of piloting())v.alt=1;
   reach(6,hz);assert.equal(at('limit'),1);const left=at('ax');
   core();assert.equal(at('limit'),2);assert((at('ax')-468)*(left-468)<=0);
   assert(at('end')-time>4);core();assert.equal(at('limit'),-1);
   assert.equal(at('bonus'),6);assert.equal(at('mode'),7);
   if(mode==='host')packet('both suns');
  }
 }
 enter(49);kills=spawned=35;assert(spawn(468));
 assert.equal(at('limit'),1);assert.equal(at('hits'),3);
 tick(Math.ceil(hz*4.6),hz);
 assert.equal(base.hp,4);assert.equal(at('limit'),2);assert(dunes.pendingSun);
 for(const o of missionObjects)o.done=true;
 kills=spawned=N;checkWin();assert.equal(state,'play','no victory with a core incoming');
 core();assert.equal(base.hp,5);assert(!dunes.pendingSun);
 assert(!dunes.exReady(),'a recovery cannot erase a leak');
 checkWin();assert.equal(state,'win');clearDebrief();
 enter(43);finishTask(missionObjects[0]);tick(Math.floor(.42*hz),hz);
 assert(!noteT||!note.includes('秒'),'static and live countdown disagree');
 assert(dunes.hint().includes('秒'));
 enter(44,'host');assert(p.x>base.x&&p.x<secondary.x);
 assert(d(ally,secondary)>59&&d(p,ally)>76);
 for(const [v,other,lane] of [[p,ally,-1],[ally,p,1]]){
  v.hp=0;v.respawn=0;tickOnlineRespawn(v,other,lane,1/hz);
  assert(v.hp===4&&d(v,other)>65&&navSafe(v,v.x,v.y),'respawn')
 }
 for(const b of targets()){
  assert(!thumbZone(b,29),'tower overlaps controls');
  assert(!walls.some(w=>rect(b.x,b.y,b.r,w)),'tower overlaps cover');
  for(const v of piloting())assert(d(b,v)>b.r+v.r,'pilot overlaps tower '+[b.x,b.y,v.x,v.y,d(v,b),b.r,v.r])
 }
}
console.log('PASS 30/60/120 Hz, opposite joint, one-hit cut, early/precise/late shots, double sun relay, missed-core recovery, dual bases, compact co-op');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname)
