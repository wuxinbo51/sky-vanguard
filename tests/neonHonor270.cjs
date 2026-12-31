// Chapter VII honors are cosmetic, per save and earned on confirmed wins only.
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
function trial(n,gold,mastery,diamond){
 const a=copy(neon.snapshot());
 a[1]=gold?neon.mark(n)[1]:0;
 a[2]=mastery?neon.mastery(n)[2]:0;
 a[5]=diamond?neon.diamond(n)[1]:0;
 return a
}
for(let n=61;n<=70;n++){
 for(const [gold,mastery,blue,hp] of [[1,1,0,5],[1,0,1,5],[0,1,1,5],[1,0,0,5],[1,1,1,4]]){
  progress=copy(fresh);progress.medals[50]=['双日归寂'];
  launch(n);neon.read(trial(n,gold,mastery,blue));(secondary||base).hp=hp;
  const score0=score;
  neon.report(true,true);neon.report(false,false);assert(!neon.honored(n));
  neon.report(true,false);const ok=!!(gold&&(mastery||blue)&&hp===5);
  assert.equal(neon.honored(n),ok);assert.equal(score,score0);
  const old=JSON.stringify(progress.medals);
  neon.report(true,false);assert.equal(JSON.stringify(progress.medals),old);
  assert.equal(storage[CAMPAIGN_KEY].medals[50][0],'双日归寂');
  progress=copy(storage[CAMPAIGN_KEY]);assert.equal(neon.honored(n),ok)
 }
 for(const compact of [false,true]){
  progress=copy(fresh);launch(n,'host');neon.read(trial(n,1,1,0));
  const pkt=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
  launch(n,'guest');neon.report(true,false);assert(!neon.honored(n));
  applyLinkSnapshot(link,pkt);neon.report(true,false);assert(neon.honored(n));
  progress=copy(fresh);neon.read(null);neon.report(true,false);assert(!neon.honored(n))
 }
}
console.log('PASS 50 full, damaged, missing, paused, lost, repeated and reloaded wins, 20 valid and rejected guest packets');
progress=copy(fresh);
for(let n=61;n<=70;n++){
 launch(n);neon.read(trial(n,1,0,1));assert(!neon.blue(n));neon.report(true,false);
 const prize=$('tidePrize');
 assert.equal(prize.dataset.crown,String(n===70));
 assert.equal((prize.innerHTML.match(/sea-stone on/g)||[]).length,n-60);
 assert.equal(prize.dataset.landmark,'true')
}
assert($('tidePrize').innerHTML.includes('霓虹之冠'));
neon.crestPanel(65);assert.equal($('tideMap').dataset.crown,'true');
neon.report(true,false);assert.equal($('tidePrize').dataset.landmark,'false');
assert(!neon.honored(50)&&!neon.honored(71));
launch(50);debrief('win');assert($('tidePrize').hidden);
launch(71);debrief('win');
// Mechanical Planet owns the shared panel from 71 onward in V0.28.0.
if(typeof forge==='undefined')assert($('tidePrize').hidden);
else{
 assert.equal($('tidePrize').dataset.forge,'1');assert(!$('tidePrize').dataset.neon);
 launch(70);debrief('win');assert(!$('tidePrize').dataset.forge);assert.equal($('tidePrize').dataset.neon,'1');
 launch(91);debrief('win');assert.equal($('tidePrize').dataset.zenith,'1');assert(!$('tidePrize').hidden);
 launch(10);debrief('win');assert($('tidePrize').hidden)
}
console.log('PASS ten stones, unique crown reveal, no score changes, reset and chapter isolation');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
