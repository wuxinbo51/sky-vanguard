// node tests/masteryPilot251.cjs campaign.html [41,42,...] [seed,seed,...] [solo|ai] [decision frames]
// Seek optional goals using real movement, fire and support. Never move game
// objects, edit HP, grant skills, force deadlines, or skip waves. Log all runs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=fs.existsSync(path.join(__dirname,'chapter150.cjs'))?__dirname:path.join(__dirname,'sky/tests');
const {pilotSource}=require(path.join(root,'sandFlights250.cjs'));
const file=process.argv[2]||'campaign.html',src=fs.readFileSync(file,'utf8');
const levels=(process.argv[3]||'41,42,43,44,45,46,47,48,49,50').split(',').map(Number);
const seeds=(process.argv[4]||'61,72,77,83,138,120,211,541').split(',').map(Number);
const mode=process.argv[5]||'solo',slow=+(process.argv[6]||5);
assert(levels.every(n=>Number.isInteger(n)&&n>=41&&n<=50)&&seeds.every(Number.isInteger)&&['solo','ai'].includes(mode)&&Number.isInteger(slow)&&slow>=1);
const names=src.slice(src.indexOf('const dunes=')).match(/const keys=\[([^\]]+)\]/)[1].replaceAll("'","").split(',');
const index=Object.fromEntries(['rtGate','rtCharge','rtAlert','edge','rtWins'].map(key=>[key,names.indexOf(key)]));
assert(Object.values(index).every(i=>i>0));
let pilot=pilotSource(src);
function replace(a,b){assert(pilot.includes(a),a);pilot=pilot.replace(a,b)}
replace('  const aerial=', `
  const ch=${JSON.stringify(index)};
  const gate=level===43&&s[ch.rtGate]>time&&s[21]>time?gates[(s[20]-1)>>1]:null;
  const rescue=level===47&&s[ch.rtAlert]>time?beacons[s[ch.rtGate]]:null;
  const ambush=level===48&&act===3&&s[11]?{x:s[3]+(s[3]<468?101:-101),y:s[4]+(s[4]>200?-51:52)}:null;
  const cargoWind=level===41&&cargo&&s[33]!==cargo.i+1;
  if(cargoWind)site={x:468,y:s[8]?s[31]:254};
  if(gate||rescue||ambush)site=gate||rescue||ambush;
  if(level===46&&site?.type==='C'&&!missionObjects[site.i+1].done&&taskReady(missionObjects[site.i+1]))site=missionObjects[site.i+1];
  const hinge=level===45&&act===4&&s[11]?{x:s[5]+Math.sign(s[ch.edge])*55,y:s[6]+12}:null;
  const lens=orb?(time-s[1])/(s[2]-s[1]):1;
  const aerial=`);
replace(" const shootAt=orb?focus:", " const shootAt=hinge||(orb?lens>=.32?focus:null:");
replace("site:enemy;","site:enemy);");
replace('const evade=beam||imminent||','const evade=beam||imminent&&!ambush||');
replace('if(imminent&&!p.alt','if(imminent&&!ambush&&!p.alt');
replace('  if(dest){',`
  if(ambush&&!p.alt&&navLine(p,p,ambush))dest=d(p,ambush)>14?ambush:null;
  if(gate)dest=gate;
  if(dest){`);
replace('orb&&d(p,focus)<55||imminent&&dunes.danger(p)<.22||[41,43,46,47].includes(level)&&Math.abs(p.y-stream)<=35&&s[18]<=time&&(level!==41||cargo||front)',`
   orb&&lens>=.34&&d(p,focus)<55||level===42&&s[ch.rtCharge]||gate&&d(p,gate)<109||
   rescue&&d(p,rescue)<53||!ambush&&imminent&&dunes.danger(p)<.22||
   cargoWind&&Math.abs(p.x-468)<54&&Math.abs(p.y-stream)<=35&&s[18]<=time||
   front&&!cargoWind&&!gate&&Math.abs(p.y-stream)<=35&&s[18]<=time`);
replace("fire=!!shootAt&&!p.alt;", "fire=!!shootAt&&!p.alt&&!(level===48&&(act===2||act===3));");
replace(" let last,stuck=0",`
 const gates=[{x:421,y:192},{x:532,y:247},{x:432,y:127},{x:488,y:223}];
 const beacons=[{x:379,y:231},{x:613,y:306},{x:313,y:217}];
 let last,stuck=0`);
function run({levels,seeds,mode,slow}){
 sound=musicOn=cloudEnabled=false;
 const record=traceEvent;
 let counts;
 traceEvent=(name,data)=>{
  if(name.startsWith('sand_'))counts[name]=(counts[name]||0)+1;
  record(name,data)
 };
 for(const seed of seeds)for(const n of levels){
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  counts={};clearDebrief();state='play';level=n;link=null;coopMode=mode==='ai';reset();clearTouch();
  const think=autopilot('read');
  for(let i=0;i<12600&&state==='play';i++){
   if(i%slow===0)think();
   step(1/30,false);assert(Number.isFinite(time+base.hp+p.hp+p.x+p.y));
  }
  const mastery=state==='win'&&dunes.exReady();
  if(state==='win'){assert.equal(kills,N);assert(objectiveDone());if(n===47)assert(escortArrived)}
  if(mastery)assert(dunes.mastered(n),'save '+n);
  console.log(JSON.stringify({n,seed,mode,slow,state,mastery,time:+time.toFixed(2),kills,N,counts}));
  assert(state==='win'||state==='lost','timeout '+n+' seed '+seed)
 }
}
const checks=pilot+';('+run.toString()+')('+JSON.stringify({levels,seeds,mode,slow})+');';
const chapter=fs.readFileSync(path.join(root,'chapter150.cjs'),'utf8');
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"))
 .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
 .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
new Function('checks','require','process','__dirname',footer)(checks,require,{argv:['node','test',file]},root);
