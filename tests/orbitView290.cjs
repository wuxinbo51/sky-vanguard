// SKY_SHOTS=/tmp/check CHROMIUM_PATH=/usr/bin/chromium node tests/orbitView290.cjs campaign.html
// Play the real encounters locally with the flight policy. Do not submit results.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
const {pilotSource}=require('./orbitFlights290.cjs'),src=fs.readFileSync(file,'utf8');
function hooks(processPolicy){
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
  for(const [ctx,n] of depth)if(n!==(before.get(ctx)||0))throw Error('unbalanced draw on '+level+' '+orbit.boss.phase()+' '+n);
 }
 window.stage=([n,seed])=>{
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  clearDebrief();state='play';level=n;link=null;coopMode=false;reset();clearTouch();
  $('overlay').style.display='none';modeUI();think=autopilot(processPolicy);frame=0;
  return window.advance('start')
 };
 window.warmed=()=>!!sky24.tiled&&!!worldArt.active;
 window.advance=goal=>{
  const stop=frame+(typeof goal==='number'?goal:11500);
  while(goal!=='start'&&state==='play'&&frame<stop){
   const v=orbit.boss.view();
   if(Array.isArray(goal)&&v.mode===goal[0]&&v.stage===goal[1]&&time>=v.start+goal[2])break;
   if(goal==='tether'&&orbit.tether.view()?.t>.62||goal==='street'&&orbit.works.view()?.t>.125||goal==='last'&&v.last===1&&time-v.start>.47||goal==='moon'&&v.mode===5&&v.last===1&&v.moon)break;
   if(frame%5===0)think();
   step(1/30,false);frame++
  }
  const geometry=()=>JSON.stringify([time,base,p,ally,kills,spawned,walls,turrets,foes,missionObjects,shots,loot,powerItems,orbit.snapshot()]);
  const before=geometry();hud();checkedDraw();
  if(before!==geometry())throw Error('draw changed simulation on '+level);
  if(state==='win'&&salute?.shot)drawSalute(salute.start+219);
  const v=orbit.boss.view();
  return {state,frame,mode:v.mode,phase:v.stage,kills,hp:p.hp,base:baseMin(),hint:orbit.hint()}
 };
 window.benchmark=()=>{
  const sample=[];
  for(let i=0;i<64;i++){const start=performance.now();hud();checkedDraw();sample.push(performance.now()-start)}
  sample.sort((a,b)=>a-b);return [sample[32],sample[60]]
 }
}
const html=src.replace('function loop(t){',()=>';'+pilotSource(src)+';('+hooks.toString()+')('+JSON.stringify(process.env.ORBIT_STYLE||'read')+');function loop(t){if(state!=="ready")return;')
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
  const levels=(process.env.ORBIT_LEVELS||'81,82,83,84,85,86,87,88,89,90').split(',').map(Number);
  for(const n of levels){
   const goals=process.env.ORBIT_CAPTURE?[process.env.ORBIT_CAPTURE]:n===85?[[3,1,.21],[4,1,.08],[3,2,.18],[8,2,.12],'last']:n===90?[[5,1,.21],[5,2,.24],[5,3,.18],[8,3,.1],'moon']:[24,'street'];
   let pass=false;
   for(const seed of [61,72,77,83,138,120,211,541]){
    await p.emulateMedia({reducedMotion:mobile?'reduce':'no-preference'});
    await start(n,seed);await p.waitForFunction(()=>warmed());await draw(0);
    let count=0;
    for(const goal of goals){
     const z=await draw(goal);
     if(z.state!=='play'||Array.isArray(goal)&&(z.mode!==goal[0]||z.phase!==goal[1]))break;
     await shot(p,'orbit'+n+'-'+(++count));
     if(n%5===0&&count===3)console.log(n,'render CPU ms median/p95',await p.evaluate(()=>benchmark()))
    }
    if(count!==goals.length)continue;
    if(process.env.ORBIT_CAPTURE){pass=true;break}
    const z=await draw('end');if(z.state==='win'){
     if(n%5===0)await shot(p,'orbit'+n+'-final');
     console.log(n,seed,z.frame,count,z.state);pass=true;break
    }
   }
   assert(pass,'no full route for '+n)
  }
  await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
