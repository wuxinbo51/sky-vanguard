// Offline save, repeated challenge, mines, and host/guest replication.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const storage={};
localStorage.setItem=(k,s)=>storage[k]=JSON.parse(s);
const fresh=JSON.stringify(progress),copy=v=>JSON.parse(JSON.stringify(v));
function play(n,online=false){
 clearDebrief();level=n;state='play';coopMode=online;link=online?mock('host'):null;
 if(link)Object.assign(link,{connected:true,started:true,round:1});
 reset();clearTouch()
}
for(let n=51;n<=60;n++){
 const gold=tide.mark(n),ex=tide.mastery(n);
 progress=JSON.parse(fresh);progress.medals[50]=['双日归寂'];
 play(n);
 const frame=copy(tide.snapshot());
 frame[1]=gold[1];frame[2]=ex[2];tide.read(frame);
 assert(tide.achieved()&&tide.exReady());
 tide.report(true,true);tide.report(false,false);assert(!tide.mastered(n));
 play(n);assert(!tide.achieved()&&!tide.exReady());
 tide.read(frame);const oldScore=score;tide.report(true,false);
 assert.equal(score,oldScore);
 assert(tide.mastered(n)&&progress.medals[n].includes(gold[0]));
 const before=JSON.stringify(progress.medals);
 tide.report(true,false);assert.equal(before,JSON.stringify(progress.medals));
 assert.equal(JSON.stringify(storage[CAMPAIGN_KEY].medals),before);
 assert.equal(progress.medals[50][0],'双日归寂');
 for(const compact of [false,true]){
  progress=JSON.parse(fresh);play(n,true);tide.read(frame);
  const pack=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
  link=mock('guest');link.connected=true;applyLinkSnapshot(link,pack);
  assert(tide.exReady()&&tide.achieved());assert.equal(level,n);
  for(const bad of [frame.slice(0,2),[n,99,...frame.slice(2)],frame.slice(0,5).concat([[0,0,0,2]]),[1,...frame.slice(1)]]){
   tide.read(bad);assert(!tide.exReady());tide.report(true,false);assert(!tide.mastered(n))
  }
  tide.read(frame);tide.report(true,false);assert(tide.mastered(n));
 }
}
console.log('PASS ten normal and mastery pairs, pause, failure, retry, old medals, non-duplication, invalid and successful co-op frames');
const mine=tide.medusa;
for(const hz of [30,60,120]){
 for(const n of [53,56,57,58,60])for(const method of ['shot','dash','miss','counter']){
  play(n,true);time=1;
  const w={53:3,56:2,57:1,58:1,60:3}[n];mine.spawn(w);assert(mine.live);
  const raw=copy(tide.snapshot());assert.equal(raw[5][3],n===53?2:3);
  const ship=base;
  const shot=team=>{const q=mine.point();return mine.intercept({team,x:q.x+40,y:q.y,life:1,r:3},q.x-40,q.y)};
  assert(!shot('enemy'));
  if(method==='shot'){
   for(let i=0;i<raw[5][3];i++)assert(shot('player'));assert(!shot('player'))
  }else if(method==='dash'){
   Object.assign(ally,mine.point(),{alt:0,boost:.1});mine.tick()
  }else if(method==='counter'){
   if(n===53){
    const o=missionObjects[0];finishTask(o);Object.assign(p,{x:o.x,y:o.y,boost:.1});fieldTick(1/hz)
   }else if(n===56||n===57){finishTask(missionObjects[0]);finishTask(missionObjects[1])}
   else if(n===58){
    finishTask(missionObjects[0]);cargo=missionObjects[1];p.boost=.1;fieldTick(1/hz)
   }else mine.clear('test')
  }else{
   for(let i=0;i<7*hz;i++){time+=1/hz;mine.tick()}
  }
  assert(!mine.live,n+' '+method);assert.equal(ship.hp,method==='miss'?4:5,n+' '+method);
  if(n===57)assert.equal(tide.snapshot()[2],method==='miss'?0:1);
  if(method==='shot'){
   tide.read(raw);assert(mine.live);
   const packet=copy(compactFrame(link,linkSnapshot()));
   link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
   assert.deepEqual(copy(tide.snapshot()),raw);draw();assert.deepEqual(copy(tide.snapshot()),raw)
  }
 }
}
console.log('PASS mines at 30/60/120 Hz, incoming, protected routes, player shot, remote dash, impact and compact transfer');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
