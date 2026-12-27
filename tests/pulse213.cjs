// CHROMIUM_PATH=... node tests/pulse213.cjs [campaign.html|mobile-offline/index.html]
// Use native canvas. Logic-only simulations, or drawing every 150th frame,
// miss the first frame of a warning when the radius can round below zero.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{file,load}=require('./android189.cjs');
const chapter=fs.readFileSync(__dirname+'/jade190.cjs','utf8');
const battle=chapter.slice(chapter.indexOf(' function battle(n,ai,seed)'),chapter.indexOf(' return {growth,combined,gate'))
 .replace('if(i%150===0&&state', 'if((city.pulse||i%150===0)&&state');
assert(battle.includes('city.pulse'));
function hooks(){
 sound=musicOn=cloudEnabled=false;
 let hold=true;
 function setUp(n,ai,w,stamp){
  clearDebrief();state='play';level=n;coopMode=ai;link=null;reset();clearTouch();
  $('overlay').style.display='none';modeUI();
  time=stamp;spawnCD=999;
  if(w>=0){
   kills=spawned=w*5;jade.beginWave(w);spawn(144);spawn(792)
  }else{
   kills=spawned=N-1;spawn(468);
   const e=foes[0];e.seal=0;e.hp=e.edge;jade.advanceDuel(e)
  }
 }
 window.checkWarning=([n,ai,w,stamp,hz])=>{
  hold=true;setUp(n,ai,w,stamp);
  if(w>=0){time=foes[1].specialAt;tickThreats()}
  const z=city.pulse;
  if(!z)throw Error('Missing pulse '+[n,w,stamp]);
  const first=time;
  for(const t of [first,first+1/hz,z.at-1/hz,z.at,z.at+1/hz]){
   time=t;hud();draw()
  }
  return z.span
 };
 window.startWave=ai=>{setUp(13,ai,7,66);hold=false};
 window.progress13=()=>[time,!!city.pulse,state];
 window.holdFrames=()=>hold;
 window.fly13=ai=>{hold=true;return battle(13,ai,61)}
}
const html=fs.readFileSync(file,'utf8')
 .replace('function loop(t){',()=>battle+';('+hooks.toString()+')();function loop(t){if(window.holdFrames()&&state!=="ready")return;')
 .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();')
 .replace(/<script src="sky-rank\.js[^>]+><\/script>/,'');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-accelerated-2d-canvas']});
 try{
  const {p,close}=await load(browser,file.includes('mobile-offline')?'portrait':'appleApp',file,{html,init:()=>{}});
  await p.waitForFunction(()=>!!window.checkWarning);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  // Let the unmodified requestAnimationFrame chain run from before the lock
  // through release. A thrown arc exception leaves the clock stuck at 66.21.
  for(const ai of [true,false]){
   await p.evaluate(ai=>startWave(ai),ai);
   await p.waitForFunction(()=>progress13()[1],null,{timeout:5000});
   await p.waitForFunction(()=>progress13()[0]>69.5&&!progress13()[1],null,{timeout:15000});
   assert.deepEqual(errors,[]);assert.equal((await p.evaluate(()=>progress13()))[2],'play');
   console.log('PASS',file,'level 13 wave 8 live timer',ai?'AI':'solo')
  }
  let count=0;
  for(const [n,w,stamp,span] of [[13,7,66,1.78],[15,6,82,1.54],[15,-1,60,1.85],[20,-1,150,1.65]]){
   for(const ai of [false,true])for(const hz of [30,60,120]){
    assert.equal(await p.evaluate(args=>checkWarning(args),[n,ai,w,stamp,hz]),span);count++
   }
  }
  console.log('PASS',file,count,'warning cases, first frame through release');
  for(const ai of [false,true]){
   const r=await p.evaluate(ai=>fly13(ai),ai);
   assert.equal(r.state,'win');assert.equal(r.kills,65);
   console.log('PASS',file,'13',ai?'AI':'solo',r.kills,r.state)
  }
  await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
