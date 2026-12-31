// SKY_SHOTS=/tmp/caldera CHROMIUM_PATH=/tmp/chromium node tests/lavaView232.cjs campaign.html
// Optional LAVA_LEVELS=35,40 LAVA_SEEDS=61,63 LAVA_AI=1. No synthetic phase or HP changes.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
const {pilotSource}=require('./lavaFlights232.cjs'),src=fs.readFileSync(file,'utf8');
function hooks(){
 sound=musicOn=cloudEnabled=false;
 let think,frame,events=[],regions=new Set(),phase=0,warning=-1,phaseAt=0;
 const send=traceEvent,original=CanvasRenderingContext2D.prototype.drawImage;
 traceEvent=(k,data)=>{
  if(/phase|^lava|^caldera|^forge|^cart|^escort|^cargo/.test(k))events.push([k,+time.toFixed(2)]);
  if(k==='lava_warning'||k==='lava_chase')warning=time;
  send(k,data)
 };
 CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
  if(img.src?.includes('caldera230.webp'))regions.add(args.slice(0,4).join());
  return original.call(this,img,...args)
 };
 window.stage=([n,ai,seed,policy])=>{
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  clearDebrief();state='play';level=n;link=null;coopMode=ai;reset();clearTouch();
  $('overlay').style.display='none';modeUI();think=autopilot(policy||'read');phaseAt=phase=frame=0;warning=-1;events=[];regions.clear();
  return window.advance('start')
 };
 window.warmed=()=>!!lava.ready&&!!worldArt.active;
 window.finalFrame=(ms=232)=>{
  if(state!=='win'||!salute?.crowned||!salute.shot)return false;
  drawSalute(salute.start+ms);return true
 };
 function scene(){
  const ops=lava.snapshot().ops;
  if(!ops)return '';
  if(level===34&&cargo&&ops.express&&time-cargo.pickupAt>.21&&time-cargo.pickupAt<.75)return 'relay';
  if(level===35&&lavaAce.chasing&&lavaAce.snapshot()[16]===9&&time-lavaAce.snapshot()[1]>.55)return 'swing';
  if(level===38&&ops.convoy?.kind===1&&time-ops.convoy.start>.36)return 'rush';
  if(level===38&&ops.convoy?.kind===2&&time-ops.convoy.start>.44)return 'mine';
  if(level===39&&ops.blast?.step===2&&time-ops.blast.start>.52)return 'burst';
  return ''
 }
 window.advance=goal=>{
  const stop=frame+(typeof goal==='number'?goal:10800);
  while(goal!=='start'&&state==='play'&&frame<stop){
   if(frame%2===0&&['relay','swing','rush','mine','burst'].includes(goal)&&scene()===goal)break;
   if(goal==='echo'&&lavaAce.echoing&&time>lavaAce.snapshot()[1]+.71)break;
   if(goal==='chase'&&lavaAce.chasing&&time>lavaAce.snapshot()[1]+.69)break;
   if(goal==='arc'&&lava.snapshot().arcGate&&time>lava.snapshot().arcGate.end-2.56)break;
   if(goal==='lock'&&lava.snapshot().claw?.side)break;
   if(goal==='return'&&lavaAce.closing&&time>=lavaAce.snapshot()[2]+.78)break;
   if(goal==='seal'&&lavaAce.sealing&&lavaAce.danger(p)<2.3)break;
   if(goal==='mid'&&(kills>=N*.45||time>=45))break;
   if(goal==='wave'&&lava.snapshot().cut&&time>lava.snapshot().cut.at+1.45)break;
   if(goal==='last'&&missionObjects.some(o=>o.i===6&&taskReady(o)))break;
   if(typeof goal==='string'&&goal.startsWith('boss')&&phase>=Number(goal.slice(4))){
    // Let the boss settle into its first telegraph, without modifying the clock.
    if(warning>=phaseAt-.001&&time-warning>=.36||time-phaseAt>2.1)break
   }
   if(frame%5===0)think();
   step(1/30,false);frame++;
   const ace=foes.find(e=>e.ace);
   if(ace&&(ace.acePhase||1)>phase){phase=ace.acePhase||1;phaseAt=time}
  }
  const geometry=()=>JSON.stringify([time,base,p,ally,kills,spawned,walls,turrets,foes,missionObjects,shots,loot,powerItems,lava.snapshot(),typeof lavaAce==='undefined'?null:lavaAce.snapshot?.()]);
  const before=geometry();hud();draw();
  if(before!==geometry())throw Error('draw changed simulation on '+level);
  return {scene:scene(),echo:lavaAce.echoing,arc:!!lava.snapshot().arcGate,lock:!!lava.snapshot().claw?.side,chase:lavaAce.chasing,closing:lavaAce.closing,sealing:lavaAce.sealing,front:!!lava.snapshot().cut,last:missionObjects.some(o=>o.i===6&&taskReady(o)),state,frame,time,kills,N,phase,h:p.hp,b:baseMin(),boss:bossStage(),active:!!lava.active,events:events.slice(-6),regions:[...regions]}
 }
}
const html=src.replace('function loop(t){',()=>';'+pilotSource(src)+';('+hooks.toString()+')();function loop(t){if(state!=="ready")return;')
 .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();')
 .replace(/<script src="sky-rank\.js[^>]+><\/script>/,'');
const mobile=file.includes('mobile-offline');
const levels=(process.env.LAVA_LEVELS||'31,32,33,34,35,36,37,38,39,40').split(',').map(Number);
const seeds=(process.env.LAVA_SEEDS||'61,63,65,70,85,88').split(',').map(Number);
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-accelerated-2d-canvas']});
 try{
  const {p,close}=await load(browser,mobile?'portrait':'appleApp',file,{html,init:()=>{}});
  const failures=[];p.on('pageerror',e=>failures.push(e.message));
  await p.waitForFunction(()=>!!window.stage);
  if(!mobile)await p.setViewportSize({width:1056,height:488});
  await p.waitForTimeout(500);
  const start=(n,seed=61)=>p.evaluate(args=>stage(args),[n,process.env.LAVA_AI==='1',seed]);
  const draw=goal=>p.evaluate(goal=>advance(goal),goal);
  const resources=()=>p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('caldera230.webp')).length);
  assert.equal(await resources(),0,'chapter atlas on menu');
  assert.equal((await start(30)).active,false);
  assert.equal(await resources(),0,'chapter atlas on prior chapter');
  assert(!await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>/(mill231|shrine231)/.test(r.name))));
  assert((await start(31)).active);await p.waitForFunction(()=>warmed());await p.waitForTimeout(180);
  assert(await resources()>0,'missing atlas request');
  const seen=new Set();
  for(const n of levels){
   let complete=false;
   for(const seed of seeds){
    const first=await start(n,seed);assert(first.active);
    await p.waitForFunction(()=>warmed());
    const wanted=n<34?'foundry230':n<38?'mill231':'shrine231';
    assert(await p.evaluate(id=>performance.getEntriesByType('resource').some(r=>r.name.includes(id+'.webp')),wanted),wanted);
    const goals=[['open',38],['mid','mid']];
    if(n===32)goals.splice(1,0,['arc','arc']);
    if(n===38)goals.push(['lock','lock']);
    if(n===37)goals.push(['wave','wave'],['last','last']);
    if(first.boss)goals.push(['boss1','boss1'],['boss2','boss2']);
    if(n===40)goals.push(['boss3','boss3'],['return','return']);
    let ok=true;
    for(const [label,goal] of goals){
     const s=await draw(goal);
     console.log(n,seed,label,s.frame,s.kills,s.state,s.phase,s.regions.length,JSON.stringify(s.events));
     if(label==='arc'&&!s.arc||label==='lock'&&!s.lock||label==='return'&&!s.closing){ok=false;break}
     if(n===37&&(label==='wave'&&!s.front||label==='last'&&!s.last)){ok=false;break}
     if(s.state!=='play'||label.startsWith('boss')&&s.phase!==+label.slice(4)){ok=false;break}
     assert(s.regions.length>0,'No atlas artwork was drawn for stage '+n+' at '+label);
     s.regions.forEach(r=>seen.add(r));
     await shot(p,'lava-'+n+'-'+label);
    }
    if(ok&&first.boss){
     const clear=await draw('win');
     if(clear.state!=='win')continue;
     assert(await p.evaluate(()=>window.finalFrame()),'missing finisher');
     await shot(p,'lava-'+n+'-finisher');
     if(n===40&&src.includes('phoenixWings(')){
      assert(await p.evaluate(()=>window.finalFrame(735)),'missing cooling stage');
      await shot(p,'lava-40-cooling');
      assert(await p.evaluate(()=>window.finalFrame(1610)),'missing reveal');
      await shot(p,'lava-40-crown')
     }
    }
    if(ok){complete=true;break}
   }
   assert(complete,'No seed reached all requested frames in '+n);
   if(src.includes('function opsSnapshot()')){
    for(const goal of ({34:['relay'],35:['swing'],38:['rush','mine'],39:['burst']})[n]||[]){
     let reached=false;
     for(const seed of seeds){
      await p.evaluate(args=>stage(args),[n,false,seed,goal==='mine'?'hold':'read']);
      await p.waitForFunction(()=>warmed());
      const s=await draw(goal);
      if(s.state==='play'&&s.scene===goal){
       await shot(p,'lava-'+n+'-'+goal);
       reached=true;break
      }
     }
     assert(reached,'missing '+goal+' on '+n)
    }
   }
   if([35,40].includes(n)){
    let reached=false,combo=false;
    for(const seed of seeds){
     await p.evaluate(args=>stage(args),[n,false,seed,'follow']);await p.waitForFunction(()=>warmed());
     let s=await draw('chase');
     if(!s.chase||s.state!=='play')continue;
     if(!combo){await shot(p,'lava-'+n+'-chase');combo=true}
     s=await draw('seal');if(!s.sealing||s.state!=='play')continue;
     await shot(p,'lava-'+n+'-seal');reached=true;break
    }
    assert(combo&&reached,'missing attack or red circle on '+n);
    let echo=false;
    for(const seed of seeds){
     await p.evaluate(args=>stage(args),[n,false,seed,'chase']);await p.waitForFunction(()=>warmed());
     const phase=await draw('echo');
     if(phase.state!=='play'||!phase.echo)continue;
     await shot(p,'lava-'+n+'-echo');echo=true;break
    }
    assert(echo,'missing follow-up on '+n)
   }
   if(n===37){
    await start(n);await p.waitForFunction(()=>warmed());
    const s=await draw('win');
    if(s.state==='win'){
     assert.equal(await p.locator('#s21rComboLabel').textContent(),'完美连携');
     await p.waitForFunction(()=>!document.getElementById('s21overlay').dataset.wrap);
     await p.waitForTimeout(360);
     const cell=p.locator('#s21rCombo');
     assert(await cell.isVisible(),'combo missing on victory');
     assert(await cell.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'combo overflow');
     await shot(p,'lava-37-victory')
    }
   }
  }
  const prior=await start(30);assert.equal(prior.active,false);assert.equal(prior.regions.length,0);
  assert.deepEqual(failures,[]);await close();console.log('PASS',file,levels.length,'stages, lazy loading, chapter exit and simulation geometry.',seen.size,'direct atlas regions')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
