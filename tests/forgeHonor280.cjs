// Chapter VIII honors are cosmetic, per save and earned on confirmed wins only.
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
 const a=copy(forge.snapshot());
 a[1]=gold?forge.mark(n)[1]:0;
 a[2]=mastery?forge.mastery(n)[2]:0;
 a[5]=diamond?forge.diamond(n)[1]:0;
 return a
}
for(let n=71;n<=80;n++){
 for(const [gold,mastery,blue,hp] of [[1,1,0,5],[1,0,1,5],[0,1,1,5],[1,0,0,5],[1,1,1,4]]){
  progress=copy(fresh);progress.medals[50]=['双日归寂'];
  launch(n);forge.read(trial(n,gold,mastery,blue));(secondary||base).hp=hp;
  const score0=score;
  forge.report(true,true);forge.report(false,false);assert(!forge.honored(n));
  forge.report(true,false);const ok=!!(gold&&(mastery||blue)&&hp===5);
  assert.equal(forge.honored(n),ok);assert.equal(score,score0);
  const old=JSON.stringify(progress.medals);
  forge.report(true,false);assert.equal(JSON.stringify(progress.medals),old);
  assert.equal(storage[CAMPAIGN_KEY].medals[50][0],'双日归寂');
  progress=copy(storage[CAMPAIGN_KEY]);assert.equal(forge.honored(n),ok)
 }
 for(const compact of [false,true]){
  progress=copy(fresh);launch(n,'host');forge.read(trial(n,1,1,0));
  const pkt=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
  launch(n,'guest');forge.report(true,false);assert(!forge.honored(n));
  applyLinkSnapshot(link,pkt);forge.report(true,false);assert(forge.honored(n));
  progress=copy(fresh);forge.read(null);forge.report(true,false);assert(!forge.honored(n))
 }
}
console.log('PASS 50 full, damaged, missing, paused, lost, repeated and reloaded wins, 20 valid and rejected guest packets');
progress=copy(fresh);
for(let n=71;n<=80;n++){
 launch(n);forge.read(trial(n,1,0,1));assert(!forge.blue(n));forge.report(true,false);
 const prize=$('tidePrize');
 assert.equal(prize.dataset.crown,String(n===80));
 assert.equal((prize.innerHTML.match(/sea-stone on/g)||[]).length,n-70);
 assert.equal(prize.dataset.landmark,'true')
}
assert($('tidePrize').innerHTML.includes('天工之冠'));
forge.crestPanel(75);assert.equal($('tideMap').dataset.crown,'true');
forge.report(true,false);assert.equal($('tidePrize').dataset.landmark,'false');
assert(!forge.honored(50)&&!forge.honored(81));
launch(50);debrief('win');assert($('tidePrize').hidden);
launch(81);debrief('win');
if(typeof orbit==='undefined')assert($('tidePrize').hidden);
else{
 assert.equal($('tidePrize').dataset.orbit,'1');assert(!$('tidePrize').dataset.forge);
 launch(80);debrief('win');assert.equal($('tidePrize').dataset.forge,'1');assert(!$('tidePrize').dataset.orbit);
 launch(91);debrief('win');assert.equal($('tidePrize').dataset.zenith,'1');assert(!$('tidePrize').hidden);
 launch(10);debrief('win');assert($('tidePrize').hidden)
}
console.log('PASS ten stones, unique crown reveal, no score changes, reset and chapter isolation');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
