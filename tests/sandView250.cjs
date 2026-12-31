// SKY_SHOTS=/tmp/check CHROMIUM_PATH=/usr/bin/chromium node tests/sandView250.cjs campaign.html
// Play the real encounters locally with the flight policy. Do not submit results.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
const {pilotSource}=require('./sandFlights250.cjs'),src=fs.readFileSync(file,'utf8');
function hooks(){
 sound=musicOn=cloudEnabled=false;
 let think,frame;
 // A leaked canvas save can hide an entire second-phase body while the
 // separately drawn core and simulation keep working.
 const proto=CanvasRenderingContext2D.prototype,save=proto.save,restore=proto.restore,depth=new Map();
 proto.save=function(){depth.set(this,(depth.get(this)||0)+1);return save.call(this)};
 proto.restore=function(){depth.set(this,(depth.get(this)||0)-1);return restore.call(this)};
 function checkedDraw(){
  const before=new Map(depth);
  draw();
  for(const [ctx,n] of depth)if(n!==(before.get(ctx)||0))throw Error('unbalanced draw on '+level+' '+dunes.phase()+' '+n);
 }
 window.stage=([n,seed])=>{
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  clearDebrief();state='play';level=n;link=null;coopMode=false;reset();clearTouch();
  $('overlay').style.display='none';modeUI();think=autopilot('read');frame=0;
  return window.advance('start')
 };
 window.warmed=()=>!!sky24.tiled&&!!worldArt.active;
 window.advance=goal=>{
  const stop=frame+(typeof goal==='number'?goal:11500);
  while(goal!=='start'&&state==='play'&&frame<stop){
   const s=dunes.snapshot();
   if(Array.isArray(goal)&&s[0]===goal[0]&&s[9]===goal[1]&&(goal.length<4||s[25]===goal[3])&&time>=s[1]+goal[2])break;
   if(frame%5===0)think();
   step(1/30,false);frame++
  }
  const geometry=()=>JSON.stringify([time,base,p,ally,kills,spawned,walls,turrets,foes,missionObjects,shots,loot,powerItems,dunes.snapshot()]);
  const before=geometry();hud();checkedDraw();
  if(before!==geometry())throw Error('draw changed simulation on '+level);
  if(state==='win'&&salute?.shot)drawSalute(salute.start+219);
  const s=dunes.snapshot();
  return {state,frame,mode:s[0],phase:s[9],twin:s[25],kills,hp:p.hp,base:baseMin(),hint:dunes.hint()}
 };
 window.benchmark=()=>{
  const sample=[];
  for(let i=0;i<64;i++){const start=performance.now();hud();checkedDraw();sample.push(performance.now()-start)}
  sample.sort((a,b)=>a-b);return [sample[32],sample[60]]
 }
}
const html=src.replace('function loop(t){',()=>';'+pilotSource(src)+';('+hooks.toString()+')();function loop(t){if(state!=="ready")return;')
 .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();')
 .replace(/<script src="sky-rank\.js[^>]+><\/script>/,'');
const mobile=file.includes('mobile-offline');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-accelerated-2d-canvas','--no-sandbox']});
 try{
  const {p,close}=await load(browser,mobile?'portrait':'appleApp',file,{html,init:()=>{}});
  await p.waitForFunction(()=>!!window.stage);
  if(!mobile)await p.setViewportSize({width:936,height:432});
  await p.waitForTimeout(420);
  const start=(n,seed)=>p.evaluate(args=>stage(args),[n,seed]);
  const draw=goal=>p.evaluate(g=>advance(g),goal);
  const levels=(process.env.SAND_LEVELS||'41,42,43,44,45,46,47,48,49,50').split(',').map(Number);
  for(const n of levels){
   const goals=n===45?[[2,1,.15],[3,1,.39],[4,2,.45],[7,2,.19]]:n===50?[[5,1,.58],[6,2,.09],[5,3,.69],[6,3,.08],[6,3,.09,2]]:n===49?[[5,0,.52],[6,0,.21]]:n===48?[[2,0,.05]]:n===44?[[2,0,.1]]:[n===47?700:39];
   let pass=false;
   for(const seed of [61,72,77,83,138,120,211,541]){
    await start(n,seed);await p.waitForFunction(()=>warmed());await draw(0);
    let count=0;
    for(const goal of goals){
     const z=await draw(goal);
     if(z.state!=='play'||Array.isArray(goal)&&(z.mode!==goal[0]||z.phase!==goal[1]||goal.length===4&&z.twin!==goal[3]))break;
     await shot(p,'sand'+n+'-'+(++count));
     if(n%5===0&&count===3)console.log(n,'render CPU ms median/p95',await p.evaluate(()=>benchmark()))
    }
    if(count!==goals.length)continue;
    const z=await draw('end');if(z.state==='win'){
     if(n%5===0)await shot(p,'sand'+n+'-final');
     console.log(n,seed,z.frame,count,z.state);pass=true;break
    }
   }
   assert(pass,'no full route for '+n)
  }
  await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
