// Chapter VI honors are cosmetic, per save and earned on confirmed wins only.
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
 const a=copy(tide.snapshot());
 a[1]=gold?tide.mark(n)[1]:0;
 a[2]=mastery?tide.mastery(n)[2]:0;
 a[6][0]=diamond?tide.diamond(n)[1]:0;
 return a
}
for(let n=51;n<=60;n++){
 for(const [gold,mastery,blue,hp] of [[1,1,0,5],[1,0,1,5],[0,1,1,5],[1,0,0,5],[1,1,1,4]]){
  progress=copy(fresh);progress.medals[50]=['双日归寂'];
  launch(n);tide.read(trial(n,gold,mastery,blue));(secondary||base).hp=hp;
  const score0=score;
  tide.report(true,true);tide.report(false,false);assert(!tide.honored(n));
  tide.report(true,false);const ok=!!(gold&&(mastery||blue)&&hp===5);
  assert.equal(tide.honored(n),ok);assert.equal(score,score0);
  const old=JSON.stringify(progress.medals);
  tide.report(true,false);assert.equal(JSON.stringify(progress.medals),old);
  assert.equal(storage[CAMPAIGN_KEY].medals[50][0],'双日归寂');
  progress=copy(storage[CAMPAIGN_KEY]);assert.equal(tide.honored(n),ok)
 }
 for(const compact of [false,true]){
  progress=copy(fresh);launch(n,'host');tide.read(trial(n,1,1,0));
  const pkt=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
  launch(n,'guest');tide.report(true,false);assert(!tide.honored(n));
  applyLinkSnapshot(link,pkt);tide.report(true,false);assert(tide.honored(n));
  progress=copy(fresh);tide.read(null);tide.report(true,false);assert(!tide.honored(n))
 }
}
console.log('PASS 50 full, damaged, missing, paused, lost, repeated and reloaded wins, 20 valid and rejected guest packets');
progress=copy(fresh);
for(let n=51;n<=60;n++){
 launch(n);tide.read(trial(n,1,0,1));assert(!tide.blue(n));tide.report(true,false);
 const prize=$('tidePrize');
 assert.equal(prize.dataset.crown,String(n===60));
 assert.equal((prize.innerHTML.match(/sea-stone on/g)||[]).length,n-50);
 assert.equal(prize.dataset.landmark,'true')
}
assert($('tidePrize').innerHTML.includes('深海之冠'));
tide.crestPanel(55);assert.equal($('tideMap').dataset.crown,'true');
tide.report(true,false);assert.equal($('tidePrize').dataset.landmark,'false');
assert(!tide.honored(50)&&!tide.honored(61));
launch(50);debrief('win');assert($('tidePrize').hidden);
launch(61);debrief('win');
if(typeof neon==='undefined')assert($('tidePrize').hidden);
else assert($('tidePrize').dataset.neon&&!$('tidePrize').innerHTML.includes('深海'));
console.log('PASS ten stones, unique crown reveal, no score changes, reset and chapter isolation');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
