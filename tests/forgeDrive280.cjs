// Dual-mode drive. Isolate timing, team consumption and award persistence.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const storage={},copy=o=>JSON.parse(JSON.stringify(o)),fresh=copy(progress);
localStorage.setItem=(k,v)=>storage[k]=JSON.parse(v);
function launch(n,role){
 clearDebrief();level=n;state='play';coopMode=!!role;link=role?mock(role):null;
 if(link)Object.assign(link,{connected:true,started:true,round:1});
 reset();clearTouch();
}
const core=forge.drive;
function pair(v=p){core.gain(v,false);core.gain(v,true)}
const dt=1/60;
function wait(){
 const q=core.view();assert(q);time+=q.wait+.01;core.tick(dt,false);
 assert(core.hint().includes('双炮')&&core.hint().includes('盾'))
}
for(const n of [75,80]){launch(n);pair();assert(!core.view()&&!core.snapshot().some(Boolean))}
for(const n of [71,72,73,74,76,77,78,79]){
 progress=copy(fresh);progress.medals[70]=['机械试验前的勋章'];launch(n);time=4;
 core.gain(p,false);core.miss();core.gain(p,false);assert(!core.view());
 dash();core.gain(p,true);const until=core.view().wait;
 assert(until>3.5);core.tick(dt,true);assert(core.view().wait>=until);
 time+=.2;core.tick(dt,false);assert(core.view());p.boost=0;
 wait();p.dash=0;const before=score;dash();core.tick(dt,false);
 assert(!core.view());assert(p.twinUntil>=time+5.39);assert.equal(score-before,160);
 core.tick(dt,false);assert.equal(score-before,160);p.boost=0;
 pair();wait();p.dash=0;toggle();assert(p.alt);
 shots=[{...base,team:'enemy',life:1},{...base,team:'enemy',life:1,heavy:true},
  {...base,team:'player',life:1},{...base,team:'enemy',life:1,x:base.x+193}];
 dash();core.tick(dt,false);
 assert.deepEqual(shots.map(v=>v.life),[0,1,1,1]);
 assert(base.shield>=4.59);assert.equal(score-before,540);assert(core.both);
 pair();assert(!core.view()&&core.snapshot()[1]===2);
 forge.report(false,false);forge.report(true,true);assert(!forge.paired(n));
 forge.report(true,false);forge.report(true,false);
 assert(forge.paired(n)&&!forge.honored(n)&&!forge.blue(n));
 assert.deepEqual(storage[CAMPAIGN_KEY].medals[n],['双态机师']);
 assert.equal(storage[CAMPAIGN_KEY].medals[70].length,1);
 launch(n);time=1;pair();wait();time+=6.04;dash();core.tick(dt,false);
 assert(!core.view()&&!core.both&&core.snapshot()[2]===0)
}
console.log('PASS eight regular stages, two styles, no double spend, expiry, win-only and old medals');
for(const compact of [false,true]){
 progress=copy(fresh);launch(73,'host');time=2;
 ally.dash=3.4;pair();assert(core.view().wait>=3.5);
 wait();ally.boost=.2;core.tick(dt,false);
 assert(p.twinUntil>=time+5.39&&ally.twinUntil>=time+5.39&&core.snapshot()[7]===2);
 ally.boost=0;pair(ally);wait();p.alt=1;dash();core.tick(dt,false);
 assert(core.both);const a=copy(forge.snapshot());
 const frame=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
 launch(73,'guest');pair();assert(!core.view());
 applyLinkSnapshot(link,frame);assert.deepEqual(copy(forge.snapshot()),a);
 for(const [i,value] of [[0,1],[1,3],[2,1],[3,4],[4,-1],[5,NaN],[6,0],[7,3]]){
  const b=copy(a);b[6][i]=value;b[3][1]=.2;
  assert(!forge.read(b));assert.deepEqual(copy(forge.snapshot()),a);
  forge.report(true,false);assert(!forge.paired(73));assert(forge.read(a))
 }
 forge.report(true,false);assert(forge.paired(73))
}
console.log('PASS both packet formats, guest authority, invalid data rollback, squad cooldown and ownership');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
