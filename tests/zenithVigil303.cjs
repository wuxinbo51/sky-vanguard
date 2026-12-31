// Stage 99. Exercise the existing wave slot, the two return paths and guest HUD.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const w=zenith.works,json=o=>JSON.parse(JSON.stringify(o)),snap=()=>json(zenith.snapshot());
const events=[],log=traceEvent,count=k=>events.filter(x=>x===k).length;
traceEvent=(type,data)=>{if(type==='zenith_rampart')events.push(data.kind);log(type,data)};
// Fields starting at 28, immediately after the furnace data.
const rank99=28,life99=29,armor99=30,until99=33,ward99=34,ray99=40;
const value=i=>w.snapshot()[i];
function verify(){
 const old=snap();assert(zenith.read(old));draw();assert.deepEqual(snap(),old)
}
function tick(hz,n=1){
 for(let j=0;j<n;j++){time+=1/hz;fieldTick(1/hz)}
}
function prepare(hz,n,host=false){
 clearDebrief();level=99;state='play';coopMode=host;link=host?mock('host'):null;
 if(link)Object.assign(link,{round:1,connected:true,started:true});
 reset();clearTouch();time=5;spawnCD=999;events.length=0;
 const who=host?ally:p;
 for(let i=0;i<n;i++){
  const o=missionObjects[i];kills=spawned=o.opens*5;assert(taskReady(o));finishTask(o,who);
  for(let j=0;j<3&&w.alert;j++){
   const q=w.view();assert.equal(q.slot,i);Object.assign(who,{x:q.x,y:q.y,boost:.16,alt:+(q.action==='fly')});tick(hz)
  }
  assert(!w.alert);assert.equal(count('ready'),i+1);assert.equal(value(ward99),+(i===3));verify()
 }
 for(const a of piloting())Object.assign(a,{x:185,y:155,alt:0,boost:0});
 // Wave ten must use exactly one existing slot.
 kills=spawned=45;assert(spawn(468));assert.equal(spawned,46);assert.equal(foes.length,1);
 const e=foes[0];assert(e.vigil99);assert.equal(e.hp,10);assert.equal(e.shield,n>=3?1:2);
 assert(e.special==='M'&&e.role==='siege'&&e.cover&&e.highYield);assert.equal(count('arrival'),1);
 // This wave can open with the independent spear challenge.
 if(w.alert){
  const q=w.view();assert(q.bonus);
  while(w.view()?.hits)assert(w.intercept({team:'player',life:1,x:q.x+43,y:q.y,r:4},q.x-43,q.y))
 }
 e.y=84;tick(hz);assert.equal(value(rank99),1);verify();return e
}
function warning(e,hz){
 e.lock={angle:angle(e,base),x:base.x,y:base.y,at:time+.55,duration:.55};
 const planned=e.lock.at+.83;tick(hz,Math.ceil(.12*hz));
 assert.equal(e.lock.at,planned);assert.equal(e.lock.duration,.55+.83);assert.equal(count('warning'),1)
}
function defend(who,hz){
 const q=w.homeTarget();assert(q&&q.left>0);
 Object.assign(who,{x:q.x,y:q.y,alt:1});tick(hz,Math.ceil(.15*hz));assert.equal(count('parry'),0);
 who.alt=0;who.x=q.x+q.r+2;tick(hz);assert.equal(count('parry'),0);
 who.x=q.x;tick(hz);assert.equal(count('parry'),1);assert.equal(value(until99),0);
 assert.equal(value(ray99),1);assert(!w.homeTarget());verify()
}
function hunt(e,hz){
 e.hp=5;tick(hz,2);
 assert.equal(count('hunt'),1);assert.equal(value(rank99),2);
 assert(e.special==='L'&&e.role==='hunter'&&!e.cover&&!e.highYield&&!e.lock);
 assert.equal(e.shield,2);assert.equal(value(armor99),2);assert.equal(value(life99),5);verify()
}
function rout(e,hz){
 base.shield=0;e.hp=0;kill(e,'pulse');tick(hz,3);
 assert.equal(count('rout'),1);assert.equal(value(rank99),3);assert.equal(value(life99),0);
 assert.equal(value(armor99),0);assert(base.shield>2);assert(!w.pendingStrike);verify()
}
for(const hz of [30,60,120]){
 let e=prepare(hz,4);warning(e,hz);defend(p,hz);
 assert.equal(e.hp,7);assert(!e.lock&&!e.shield&&e.frozen>0);assert(value(ward99));
 e.lock={angle:angle(e,base),x:base.x,y:base.y,at:time+.3,duration:.3};tick(hz,3);
 assert(e.lock&&count('parry')===1);hunt(e,hz);rout(e,hz);
 assert(value(until99)-time>12.8);
 {
   const o=missionObjects[4];kills=spawned=o.opens*5;assert(taskReady(o));finishTask(o,p);
   for(let i=0;i<3&&w.alert;i++){
    const z=w.view();Object.assign(p,{x:z.x,y:z.y,alt:0,boost:.2});tick(hz)
   }
   assert(!w.alert);assert(value(until99)-time>13.9);assert.equal(count('ready'),5);verify()
 }
 e=prepare(hz,4);warning(e,hz);base.shield=2;
 while(e.lock&&e.lock.at-time>.18)tick(hz);
 assert(e.lock&&value(ward99));base.shield=0;tick(hz);
 assert(!e.lock&&!value(ward99));assert.equal(count('ward'),1);
 assert.equal(value(ray99),2);assert.equal(e.hp,9);assert(base.shield>1);verify();
 e.lock={angle:angle(e,base),x:base.x,y:base.y,at:time+.1,duration:.1,vSeen:1};base.shield=0;tick(hz);
 assert(e.lock&&count('ward')===1);
 for(const n of [0,3]){
  e=prepare(hz,n);tick(hz,hz*11);assert(!value(ward99));
  warning(e,hz);assert(!w.homeTarget());Object.assign(p,{x:base.x,y:base.y-99,alt:0});
  base.shield=0;tick(hz,Math.ceil(1.15*hz));assert(e.lock&&!count('parry')&&!count('ward'));
  rout(e,hz);
  assert.equal(value(until99)>time,n===3);
  if(n===3)assert(value(until99)-time>12.8);
 }
}
console.log('PASS 99 four seals, once-only grace, low return, high/outside/expired exclusion, conditional ward, hunt and rout at 30/60/120 Hz');
for(const short of [false,true])for(const phase of ['warning','parry','hunt','rout']){
 const e=prepare(60,4,true);warning(e,60);
 if(phase!=='warning')defend(ally,60);
 if(phase==='hunt'||phase==='rout')hunt(e,60);
 if(phase==='rout')rout(e,60);
 const old=snap(),hint=w.homeHint(),target=json(w.homeTarget());
 const packet=json(short?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq,phase+" "+short+" "+JSON.stringify(packet.foes));assert.deepEqual(snap(),old);
 assert.equal(w.homeHint(),hint);assert.deepEqual(json(w.homeTarget()),target);verify();
 for(const [i,x] of [[28,4],[29,11],[30,3],[31,W+1],[32,H+1],[33,-1],[34,2],[35,-1],
   [36,W+1],[37,H+1],[38,W+1],[39,H+1],[40,4],[41,-1],[29,phase==='rout'?3:0],
   ...(phase==='warning'?[[40,1]]:[[35,0]])]){
  const bad=json(old);bad[3][i]=x;assert(!zenith.read(bad),'invalid '+i+' '+phase);
  assert.deepEqual(snap(),old);assert(zenith.read(old))
 }
}
prepare(60,3);const bad=snap();bad[3][ward99]=1;assert(!zenith.read(bad));assert(!value(ward99));
console.log('PASS 99 full and compact guest packets before/after partner return, hunt and rout, rejected corrupt vigilance fields and early ward');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
