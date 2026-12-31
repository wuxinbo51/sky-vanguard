// SKY_SHOTS=/tmp/check CHROMIUM_PATH=/usr/bin/chromium node tests/zenithView300.cjs campaign.html
// Play the real encounters locally with the flight policy. Do not submit results.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
const {pilotSource}=require('./zenithFlights300.cjs'),src=fs.readFileSync(file,'utf8');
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
  for(const [ctx,n] of depth)if(n!==(before.get(ctx)||0))throw Error('unbalanced draw on '+level+' '+zenith.boss.phase()+' '+n);
 }
 window.stage=([n,seed])=>{
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  clearDebrief();state='play';level=n;link=null;coopMode=false;reset();clearTouch();
  $('overlay').style.display='none';modeUI();think=autopilot(processPolicy);frame=0;
  return window.advance('start')
 };
 window.warmed=()=>!!sky24.tiled&&!!worldArt.active&&(level!==100||sky24.hero());
 window.advance=goal=>{
  const stop=frame+(typeof goal==='number'?goal:11500);
  while(goal!=='start'&&state==='play'&&frame<stop){
   const v=zenith.boss.view();
   if(Array.isArray(goal)&&v.mode===goal[0]&&v.stage===goal[1]&&time>=v.start+goal[2]&&(!goal[3]||v.round===goal[3]))break;
   if(goal==='hunt'&&v.hunt?.active&&v.hunt.t>.33)break;
   if(goal==='marshal'&&zenith.works.snapshot()[28]===1&&zenith.works.snapshot()[32]>50)break;
   if(goal==='hunter'&&zenith.works.snapshot()[28]===2)break;
   if(goal==='parry'&&zenith.works.snapshot()[40]===1&&time-zenith.works.snapshot()[35]<.1)break;
   if(goal==='full'&&zenith.works.view()?.caught===3)break;
   if(goal==='torch'&&zenith.works.view()?.kind===4&&zenith.works.view().step===1&&time-zenith.works.view().start>.41)break;
   if(goal==='kindled'&&zenith.works.view()?.kind===4&&zenith.works.view().caught>=2)break;
   if(goal==='salvo'&&zenith.works.snapshot()[25]>0&&time-zenith.works.snapshot()[25]>=.034&&time-zenith.works.snapshot()[25]<.14)break;
   if(goal==='blocked'&&v.blocked)break;
   if(goal==='armed'&&(v.mode===3||v.mode===5)&&!v.readyIn)break;
   if(goal==='wreath'&&v.mode===4&&v.round===1&&v.last===1&&v.live&&v.fraction>.73)break;
   if(goal==='sos'&&v.sosHits>0||goal==='street'&&zenith.works.view()?.t>.125||goal==='spark'&&v.spark)break;
   if(goal==='last'&&v.last===1&&time-v.start>.47||goal==='carry'&&v.mode===5&&v.held)break;
   if(goal==='finalSword'&&v.mode===5&&v.last===1&&v.held&&v.round===v.total)break;
   if(goal==='homeSword'&&v.mode===5&&v.last===1&&v.round===1&&v.held)break;
   if(goal==='fork'&&v.fork&&v.held||goal==='merge'&&v.forked&&v.held&&time-v.flash>.12)break;
   if(goal==='meteor'&&v.comet&&v.comet.t>.051||goal==='meteor2'&&v.round===2&&v.comet&&v.comet.t>.051)break;
   if(goal==='guardian'&&v.guardian&&!v.readyIn||goal==='unlock'&&v.round===2&&v.mode===3&&!v.guardian&&v.stage===2)break;
   if(goal==='shield'&&v.last===1&&v.guardian&&time-v.start>.42||goal==='tip'&&v.last===1&&v.mode===3&&v.round===3&&time-v.start>.47)break;
   if((goal==='charge'||goal==='chargeHigh')&&v.fin===2&&v.mode===8&&v.power>=(goal==='charge'?.29:.85))break;
   if(typeof goal==='string'&&goal.startsWith('wing')&&v.wings===Number(goal.slice(4))&&time-v.wingAt>.26)break;
   if(frame%5===0)think();
   step(1/30,false);frame++
  }
  const geometry=()=>JSON.stringify([time,base,p,ally,kills,spawned,walls,turrets,foes,missionObjects,shots,loot,powerItems,zenith.snapshot()]);
  const before=geometry();hud();checkedDraw();
  if(level===100&&state==='play'&&zenith.inBattle&&sky24.hero()&&'wings' in zenith.boss.view()){
   const paint=sky24.portrait,z=zenith.boss.view();
   let slices=0;
   try{
    sky24.portrait=(...args)=>{slices++;return paint(...args)};
    checkedDraw()
   }finally{sky24.portrait=paint}
   // Body and intact wing count are checked independently of the
   // additional core and the wing still breaking off the silhouette.
   const echo=!quietSignals.matches&&z.wings>0&&time-z.wingAt<.84;
   const sealed=z.mode!==8||z.fin===2&&z.power<1||!!z.sosHits||!!z.blocked;
   const count=7-z.wings+Number(echo)+Number(sealed);
   if(slices!==count)throw Error('wing slices '+slices+' expected '+count+' in '+goal);
  }
  if(before!==geometry())throw Error('draw changed simulation on '+level);
  if(state==='win'&&salute?.shot)drawSalute(salute.start+219);
  const v=zenith.boss.view();
  return {state,frame,mode:v.mode,phase:v.stage,kills,hp:p.hp,base:baseMin(),hint:zenith.hint()}
 };
 window.saluteAt=ms=>{
  if(!salute?.shot||!salute.crowned||salute.quiet)throw Error('missing final shot');
  const before=new Map(depth);
  drawSalute(salute.start+ms);
  for(const [ctx,n] of depth)if(n!==(before.get(ctx)||0))throw Error('unbalanced salute on '+level);
  return salute.outcome
 };
 // Exercise the fallback if the atlas has not decoded yet. It should
 // leave the collision core and the real encounter state intact.
 window.slowAtlas=()=>{
  const original=sky24.hero,z=zenith.boss.view();
  if(!z.e||z.e.r!==22)throw Error('missing hitbox');
  const snapshot=JSON.stringify(zenith.snapshot());
  try{sky24.hero=()=>false;checkedDraw()}finally{sky24.hero=original}
  if(snapshot!==JSON.stringify(zenith.snapshot()))throw Error('fallback mutated battle');
  checkedDraw()
 };
 window.benchmark=()=>{
  const sample=[];
  for(let i=0;i<64;i++){const start=performance.now();hud();checkedDraw();sample.push(performance.now()-start)}
  sample.sort((a,b)=>a-b);return [sample[32],sample[60]]
 }
}
const html=src.replace('function loop(t){',()=>';'+pilotSource(src)+';('+hooks.toString()+')('+JSON.stringify(process.env.ZENITH_STYLE||'read')+');function loop(t){if(state!=="ready")return;')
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
  const levels=(process.env.ZENITH_LEVELS||'91,92,93,94,95,96,97,98,99,100').split(',').map(Number);
  for(const n of levels){
   const expanded=src.includes('wingAt')&&src.includes('cometAt');
   const goals=process.env.ZENITH_CAPTURE?[process.env.ZENITH_CAPTURE]:
    n===99&&src.includes('vLord')?[24,'street','marshal','hunter']:
    expanded&&n===94?[24,'torch','kindled','salvo']:
    expanded&&n===95?[[3,1,.21],'armed',[4,1,.15],[3,2,.18],[3,2,.48,2],'guardian','unlock',[8,2,.12],'last','shield','tip']:
    expanded&&n===100?[[5,1,.21],'armed','carry','wing1','wing2',[5,2,.52],'fork','merge','wing3','wing4',[5,3,.18],'meteor','wing5','meteor2','wing6','homeSword','wreath','finalSword','charge','chargeHigh']:
    n===95?[[3,1,.21],[3,1,.94],[4,1,.15],[3,2,.18],[3,2,.48,2],[8,2,.12],'last']:
    n===100?[[5,1,.21],[5,1,.94],'carry',[5,2,.52],[5,3,.18],[8,3,.1],'finalSword']:[24,'street'];
   let pass=false;
   for(const seed of [61,72,77,83,138,120,211,541]){
    await p.emulateMedia({reducedMotion:mobile?'reduce':'no-preference'});
    await start(n,seed);await p.waitForFunction(()=>warmed());await draw(0);
    let count=0;
    for(const goal of goals){
     const z=await draw(goal);
     if(z.state!=='play'||Array.isArray(goal)&&(z.mode!==goal[0]||z.phase!==goal[1]))break;
     await shot(p,'zenith'+n+'-'+(++count));
     if(n===100&&(count===1||goal==='wing4'||goal==='charge'))await p.evaluate(()=>slowAtlas());
     if(n%5===0&&(count===3||goal==='chargeHigh'))console.log(n,goal,'render CPU ms median/p95',await p.evaluate(()=>benchmark()))
    }
    if(count!==goals.length)continue;
    if(process.env.ZENITH_CAPTURE){pass=true;break}
    const z=await draw('end');if(z.state==='win'){
     if(n%5===0){
      await shot(p,'zenith'+n+'-impact');
      if(!mobile)for(const ms of [950,1450,2240,2800].filter(m=>m<(n===100?3300:2300))){
       const title=await p.evaluate(arg=>saluteAt(arg),ms);
       assert.match(title,n===100?/苍穹之主/:/曙光使者/);
       await shot(p,'zenith'+n+'-final-'+ms)
      }
     }
     console.log(n,seed,z.frame,count,z.state);pass=true;break
    }
   }
   assert(pass,'no full route for '+n)
  }
  await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
