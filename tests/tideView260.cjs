// SKY_SHOTS=/tmp/check CHROMIUM_PATH=/usr/bin/chromium node tests/tideView260.cjs campaign.html
// Play the real encounters locally with the flight policy. Do not submit results.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
const {pilotSource}=require('./tideFlights260.cjs'),src=fs.readFileSync(file,'utf8');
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
  for(const [ctx,n] of depth)if(n!==(before.get(ctx)||0))throw Error('unbalanced draw on '+level+' '+tide.boss.phase()+' '+n);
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
   const v=tide.boss.view(),s=[v.mode,v.start,0,0,0,0,0,0,0,v.stage];s[25]=v.extra;
   if(Array.isArray(goal)&&s[0]===goal[0]&&s[9]===goal[1]&&(goal.length<4||s[25]===goal[3])&&time>=s[1]+goal[2])break;
   if(typeof goal==='string'&&goal!=='end'){
    const c=tide.reef.crossing(),h=tide.snapshot()[6];
    if(goal==='ambush'&&tide.ambush.live||goal==='heavy'&&tide.ambush.live&&tide.ambush.point()?.count===1||goal==='last'&&v.last===1&&time-v.start>.86||goal==='shark'&&h[1]>0||goal==='rescue'&&c?.kind===3||goal==='gate'&&c?.kind===2||goal==='eel'&&c?.kind===1)break
   }
   if(frame%5===0)think();
   step(1/30,false);frame++
  }
  const geometry=()=>JSON.stringify([time,base,p,ally,kills,spawned,walls,turrets,foes,missionObjects,shots,loot,powerItems,tide.snapshot()]);
  const before=geometry();hud();checkedDraw();
  if(before!==geometry())throw Error('draw changed simulation on '+level);
  if(state==='win'&&salute?.shot)drawSalute(salute.start+219);
  const v=tide.boss.view(),s=[v.mode,v.start,0,0,0,0,0,0,0,v.stage];s[25]=v.extra;
  return {state,frame,mode:s[0],phase:s[9],twin:s[25],kills,hp:p.hp,base:baseMin(),hint:tide.hint()}
 };
 window.benchmark=()=>{
  const sample=[];
  for(let i=0;i<64;i++){const start=performance.now();hud();checkedDraw();sample.push(performance.now()-start)}
  sample.sort((a,b)=>a-b);return [sample[32],sample[60]]
 }
}
const html=src.replace('function loop(t){',()=>';'+pilotSource(src)+';('+hooks.toString()+')('+JSON.stringify(process.env.TIDE_STYLE||'read')+');function loop(t){if(state!=="ready")return;')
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
  const levels=(process.env.TIDE_LEVELS||'51,52,53,54,55,56,57,58,59,60').split(',').map(Number);
  for(const n of levels){
   const goals=process.env.TIDE_CAPTURE?[process.env.TIDE_CAPTURE]:n===55?[[3,1,0],[4,1,.39],[5,2,.11],[8,2,.19],'last']:n===60?[[6,1,1.77],[7,2,.11],[6,3,1.25,1],[7,3,.08,1],[8,3,.08],'last']:n===59?[725,'rescue']:n===51?['eel']:n===52?['gate']:[24,'shark'];
   let pass=false;
   for(const seed of [61,72,77,83,138,120,211,541]){
    await start(n,seed);await p.waitForFunction(()=>warmed());await draw(0);
    let count=0;
    for(const goal of goals){
     const z=await draw(goal);
     if(z.state!=='play'||Array.isArray(goal)&&(z.mode!==goal[0]||z.phase!==goal[1]||goal.length===4&&z.twin!==goal[3]))break;
     await shot(p,'tide'+n+'-'+(++count));
     if(n%5===0&&count===3)console.log(n,'render CPU ms median/p95',await p.evaluate(()=>benchmark()))
    }
    if(count!==goals.length)continue;
    if(process.env.TIDE_CAPTURE){pass=true;break}
    const z=await draw('end');if(z.state==='win'){
     if(n%5===0)await shot(p,'tide'+n+'-final');
     console.log(n,seed,z.frame,count,z.state);pass=true;break
    }
   }
   assert(pass,'no full route for '+n)
  }
  await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
