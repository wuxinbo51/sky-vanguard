// Isolated gold rail fixtures. The normal-input sweeps test complete sorties.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const rails=neon.chain,street=neon.streets,copy=v=>JSON.parse(JSON.stringify(v));
const levels=[61,62,63,64,66,67,68,69];
function enter(n,host=false){
 level=n;state='play';coopMode=host;link=host?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();time=4;spawnCD=999;
}
function tick(hz,seconds){
 for(let i=0;i<Math.ceil(hz*seconds);i++){
  time+=1/hz;fieldTick(1/hz)
 }
}
function place(v,z,alt=0,boost=0){Object.assign(v,{x:z.x,y:z.y,alt,boost})}
function counter(o,v,hz){
 kills=spawned=o.opens*5;assert(taskReady(o));
 place(v,o,+(o.type==='R'));
 if(o.type==='D')finishTask(o,v);
 else if(o.type==='S'){advanceTasks(1/hz);assert(cargo===o);tick(hz,.1)}
 else advanceTasks(1.6);
 const q=street.view();assert(q&&!q.bonus);
 place(v,q,+(q.action==='fly'),.22);tick(hz,.05);
 if(q.kind===5){
  assert.equal(street.view().kind,6);
  place(v,street.view(),0,.22);tick(hz,.05)
 }
 if(o.type==='S'){
  assert.equal(rails.snapshot()[1],0,'stamp alone should not launch the rail');
  place(v,{x:base.x,y:base.y-64});advanceTasks(1/hz)
 }
 assert(o.done&&!street.alert,'counter '+level+'/'+o.i)
}
function pair(hz,v=p){
 counter(missionObjects[0],v,hz);
 assert.equal(rails.snapshot()[0],1);
 assert(!rails.view());
 v.dash=3.48;
 counter(missionObjects[1],v,hz);
 const z=rails.view();
 assert(z&&z.action==='dash','missing gold rail '+level);
 assert.equal(rails.snapshot()[1],1);
 assert.equal(rails.snapshot()[0],0);
 assert(z.readyIn>0&&z.readyIn<3.7&&z.left>z.readyIn+2);
 return z
}
function valid(){
 const before=copy(neon.snapshot());
 assert(neon.read(before),'own rail packet '+JSON.stringify(before));
 assert.deepEqual(copy(neon.snapshot()),before)
}
for(const n of [1,60,65,70,71]){
 enter(n);rails.success({kind:2},p,true);rails.success({kind:2},p,true);
 assert(!rails.view()&&!rails.hint());
 assert(!rails.read([0,1,3,10,11,0]))
}
for(const n of levels)for(const hz of [30,60,120]){
 enter(n);const z=pair(hz);
 const total=score,armor=p.hp,city=baseMin();
 for(let i=0;i<hz*z.left+1;i++){
  const a=rails.view();
  if(a){
   assert(!thumbZone(a,a.r));assert(navSafe({r:a.r},a.x,a.y));
   assert(!missionObjects.some(o=>!o.done&&d(o,a)<a.r+43),'rail covers site '+n);
   assert(rails.hint()&&!rails.hint().includes('undefined'));
   place(p,a,+(i%2===0),i%2===0?.22:0);
  }
  tick(hz,1/hz)
 }
 assert(!rails.view());assert.equal(score,total);assert.equal(p.hp,armor);assert.equal(baseMin(),city);
 assert.equal(rails.snapshot()[5],0);valid();
 for(const perfect of [false,true]){
  enter(n);const a=pair(hz);
  tick(hz,a.readyIn+(a.left-a.readyIn)*(perfect?.48:.15));
  const q=rails.view();assert.equal(q.perfect,perfect);
  const old=score,hp=baseMin(),cd=p.dash;
  const enemy={x:q.x+90,y:q.y,life:2,team:'enemy'};
  shots=[enemy,{...enemy,heavy:true},{...enemy,team:'player'}];
  place(p,q,0,.22);tick(hz,.02);assert(!rails.view());
  assert.equal(score-old,perfect?360:180);assert.equal(baseMin(),hp);
  assert.equal(rails.snapshot()[5],1);assert(p.rapid>4);assert.equal(p.dash,cd);
  assert(!shots[0].life&&shots[1].life===2&&shots[2].life===2);
  const won=score;tick(hz,.12);assert.equal(score,won);valid()
 }
}
console.log('PASS eight level integrations, optional runs, gold star and no-risk expiry at 30/60/120 Hz');
for(const n of levels){
 enter(n,true);
 for(const v of missionObjects.slice(0,2))v.done=true;
 rails.success({kind:2,bonus:1},p);assert.equal(rails.snapshot()[0],0);
 rails.success({kind:5},p);assert.equal(rails.snapshot()[0],0);
 rails.success({kind:2},p);rails.miss();assert.equal(rails.snapshot()[0],0);
 p.dash=3.5;ally.dash=2.2;
 rails.success({kind:2},p);rails.success({kind:3},p);
 const a=rails.view();assert(a.readyIn>=3.5);
 const save=copy(rails.snapshot());
 for(const bad of [null,[],[...save,0],save.map(()=>NaN),Array(6),[2,1,1,3,4,0],
   [0,1,-999,3,4,0],[0,1,1,3,3,0],[0,1,1,3,4,1],[0,1,1,3,9,0]]){
  assert(!rails.read(bad));assert.deepEqual(copy(rails.snapshot()),save)
 }
 const pts=score;place(p,a,0,.24);tick(60,.2);p.boost=0;assert.equal(score,pts);
 tick(60,a.readyIn+.1);
 const q=rails.view();place(p,q,0,.2);place(ally,q,0,.2);
 tick(60,.02);assert.equal(score-pts,180);assert.equal(rails.snapshot()[5],1);
 assert(p.rapid>=4.8&&ally.rapid>=4.8);
 missionObjects.forEach(o=>o.done=true);
 rails.success({kind:4},ally);rails.success({kind:4},ally);
 const b=rails.view();assert(b&&b.readyIn>=3.5);
 assert(Math.hypot(b.mx-a.mx,b.my-a.my)>=37,'repeated track '+n);
 assert(!street.pendingStrike);
 kills=spawned=N;checkWin();assert.equal(state,'win');clearDebrief()
}
console.log('PASS cooldown, chain breaks, guest-safe score, alternate rails and unblocked victory');
// New objectives always take precedence, and a dash used for a parcel
// must not accidentally consume a second, unrelated dash window.
enter(64);const old=pair(60);
const parcel=missionObjects[2];kills=spawned=parcel.opens*5;place(p,parcel);
advanceTasks(.02);assert(cargo);tick(60,.5);
assert(!rails.view()&&!rails.hint()&&street.alert);
place(p,street.view(),0,.22);tick(60,.1);valid();
assert(!rails.view()&&rails.snapshot()[5]===0);
place(p,{x:base.x,y:base.y-63});advanceTasks(.02);
assert(rails.view()&&Math.abs(old.left-rails.view().left)<1e-6);
const panel=document.getElementById('battleStage'),backup=panel.skyPads;
enter(61);const original=pair(60);
panel.skyPads=[{x:original.mx,y:original.my,r:48}];
enter(61);const chosen=pair(60);
assert(Math.hypot(chosen.mx-original.mx,chosen.my-original.my)>80);
for(let i=0;i<240;i++){
 const q=rails.view();
 if(q)assert(d(q,panel.skyPads[0])>q.r+48);
 tick(60,1/60)
}
panel.skyPads=backup;
console.log('PASS parcel priority, independent clocks and relocated control pad');
for(const wire of [false,true])for(const n of levels){
 enter(n,true);pair(60,ally);tick(60,.21);
 const old=copy(neon.snapshot()),point=copy(rails.view());
 const packet=copy(wire?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq);
 assert.deepEqual(copy(neon.snapshot()),old);assert.deepEqual(copy(rails.view()),point);
 draw();assert.deepEqual(copy(neon.snapshot()),old);
 rails.success({kind:4},p,true);rails.miss();tick(60,1/60);
 assert.deepEqual(copy(rails.snapshot()),old[6])
}
console.log('PASS sixteen active rail transfers, raw and compact packets, guest read-only');
// Crossing a rail is a third, independent pursuit. Replay a confirmed
// award, lose before settlement and compare both branches of perfection.
const storage={};
localStorage.setItem=(k,v)=>storage[k]=JSON.parse(v);
for(const n of levels)for(const choice of ['lost','wing','gold','master','blue','decline','damaged']){
 progress.medals={60:['深海蓝钻']};
 enter(n);const a=pair(60);
 tick(60,a.readyIn+(a.left-a.readyIn)*.47);
 const z=rails.view();
 if(choice!=='decline'){
  place(p,z);p.dash=0;dash();tick(60,1/60);
  assert.equal(rails.snapshot()[5],1)
 }else tick(60,5);
 // Four chapter counters can finish independently of the two optional rails.
 const before=copy(neon.snapshot());
 before[1]=choice==='wing'?0:neon.mark(n)[1];
 before[2]=['master','decline','damaged'].includes(choice)?neon.mastery(n)[2]:0;
 before[5]=choice==='blue'?neon.diamond(n)[1]:0;
 assert(neon.read(before));
 if(choice==='damaged')(secondary||base).hp=4;
 assert(!neon.winged(n));
 neon.report(true,true);assert(!neon.winged(n));
 if(choice==='lost')finish(false,'test');
 else{
  missionObjects.forEach(o=>o.done=true);
  kills=spawned=N;checkWin();assert.equal(state,'win')
 }
 const expected=choice!=='lost'&&choice!=='decline';
 assert.equal(neon.winged(n),expected);
 assert.equal(neon.honored(n),['master','blue','decline'].includes(choice));
 assert.equal(neon.blue(n),choice==='blue');
 const prior=copy(progress.medals);
 neon.report(choice!=='lost',false);
 assert.deepEqual(copy(progress.medals),prior);
 progress=copy(storage[CAMPAIGN_KEY]);
 assert(neon.winged(n)===expected&&progress.medals[60][0]==='深海蓝钻');
 assert(!neon.winged(65)&&!neon.winged(70));
 clearDebrief()
}
console.log('PASS 56 wing, loss, pause, repeat, gold, perfect, diamond and save/reload cases');

`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname)
