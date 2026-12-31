// Native browser capture of Chapter 3. Test-only steering lives outside the release.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
const src=fs.readFileSync(file,'utf8');
const nav=src.slice(src.indexOf('function routeToFire('),src.indexOf('function steerEnemy('))
 .replace('function routeToFire(e,target)','function headTo(e,target,rad)')
 .replace(/if\(dist>=\(isBase\(target\).*?\{end=i;break\}/,'if(dist<=rad){end=i;break}');
const pilot=fs.readFileSync(__dirname+'/polarFlights220.cjs','utf8').split('function autopilot(){')[1].split('for(const seed of seeds)')[0];
function hooks(){
 sound=musicOn=cloudEnabled=false;
 let think,frame,ending=0,stamps=new Set(),evs=[];
 window.cues=[];
 const soundEvent=sfx;
 sfx=kind=>{window.cues.push([time,kind,p?.tier||0]);return soundEvent(kind)};
 const orig=CanvasRenderingContext2D.prototype.drawImage,log=traceEvent;
 traceEvent=(key,...more)=>{if(/frost_|ice|convoy|waypoint|cargo|ace_phase/.test(key))evs.push([key,+time.toFixed(2)]);log(key,...more)};
 CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
  if(img.src?.endsWith('polar220.webp'))stamps.add(args.slice(0,4).join());
  return orig.call(this,img,...args)
 };
 window.stage=([n,ai=false,seed=61])=>{
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  clearDebrief();state='play';level=n;link=null;coopMode=ai;reset();clearTouch();
  $('overlay').style.display='none';modeUI();think=autopilot();ending=0;frame=0;evs=[];window.cues=[];stamps.clear();
  window.redraw(0)
 };
 window.warmed=()=>polar.ready&&worldArt.active&&bplus.masonry;
 window.redraw=(stepCount=0)=>{
  for(let k=0;k<stepCount&&state==='play';k++){
   if(frame%5===0)think();
   step(1/30,false);frame++
  }
  const geometry=()=>JSON.stringify([time,base,p,ally,kills,spawned,walls,turrets,foes,missionObjects,shots,loot,powerItems,polar.snapshot(),polar.encodeOps(),polar.trialState()]);
  const saved=geometry();hud();draw();
  if(salute&&state==='win'){
   clearTimeout(wrapTimer);drawSalute(salute.start+ending*1000/30);ending++
  }
  if(saved!==geometry())throw Error('draw changed simulation in '+level);
  return {state,frame,time,kills,N,h:p.hp,b:baseMin(),events:evs,stamps:[...stamps]}
 }
}
const html=src.replace('function loop(t){',()=>';'+nav+';const policy="read";function autopilot(){'+pilot+';('+hooks.toString()+')();function loop(t){if(state!=="ready")return;')
 .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();')
 .replace(/<script src="sky-rank\.js[^>]+><\/script>/,'');
const mobile=file.includes('mobile-offline');
const clips=process.env.POLAR_MOVIE;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-accelerated-2d-canvas']});
 try{
  const {p,close}=await load(browser,mobile?'portrait':'appleApp',file,{html,init:()=>{}});
  p.on('pageerror',e=>console.error(e.message));
  await p.waitForFunction(()=>!!window.stage);
  if(!mobile)await p.setViewportSize({width:1056,height:488});
  await p.waitForTimeout(470);
  assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('polar220.webp'))),false);
  const begin=(n,ai=false,seed=61)=>p.evaluate(args=>stage(args),[n,ai,seed]);
  const draw=n=>p.evaluate(n=>redraw(n),n);
  let count=0;
  if(!clips){
   await p.route('**/polar220.webp',route=>++count===1?route.abort():route.fallback());
   const failed=p.waitForEvent('requestfailed',r=>r.url().endsWith('polar220.webp'));
   await begin(21);await failed;await p.waitForTimeout(250);assert.equal((await draw(64)).stamps.length,0);
   await p.waitForTimeout(4900);
  }
  await begin(21);await p.waitForFunction(()=>warmed());await p.waitForTimeout(130);
  const seen=new Set();
  for(const [n,ai,seed,at,dur] of JSON.parse(clips||'[[21,0,61,1.8],[22,0,61,58.5],[23,0,61,1.2],[24,0,61,1.51],[25,0,61,23.3],[25,0,61,121.5],[25,0,61,130.7],[26,0,61,0.3],[26,0,61,6.1],[27,0,61,29.0],[28,0,61,17],[29,0,61,1.86],[30,0,63,100.4],[30,0,63,115.3],[30,0,63,131.1],[30,0,63,135.4]]')){
   await begin(n,!!ai,seed);
   let s=await draw(Math.round(at*30));assert.equal(s.state,'play',JSON.stringify({n,...s}));assert(s.stamps.length>=4);
   if(clips){
    const frames=Math.round(dur*30);
    for(let j=0;j<frames;j++){
     if(j)s=await draw(1);
     if(s.state!=='play'&&n!==30)break;
     const data=await p.screenshot({type:'jpeg',quality:90});
     fs.writeFileSync(process.env.FRAME_DIR+'/'+n+'-'+String(j).padStart(4,'0')+'.jpg',data)
    }
    fs.writeFileSync(process.env.FRAME_DIR+'/'+n+'.json',JSON.stringify({at,frames,cues:await p.evaluate(()=>window.cues)}))
   }else await shot(p,'ice-'+n+'-'+at);
   for(const k of s.stamps)seen.add(k);
   console.log(n,s.frame,s.kills,s.state,JSON.stringify(s.events.filter(q=>q[0]!=='ice_dash').slice(-7)));
  }
  if(!clips){
   // Draw both sides of the actual crack, burst, shatter and score handoff.
   for(let j=0;j<6;j++)assert.equal((await draw(5)).state,'play');
   const victory=await draw(30*35);assert.equal(victory.state,'win');
   assert(victory.events.some(([k])=>k==='ice_fault'));assert(victory.events.filter(([k])=>k==='ice_phase').length===2);
   for(let i=0;i<76;i++){await draw(0);if(i===6||i===45)await shot(p,'crown-'+i)}
   console.log('PASS 3 boss phases and 77 victory frames');
   for(const n of [20,31]){await begin(n);assert.deepEqual((await draw(1)).stamps,[])}
   assert.equal(count,2);console.log('PASS',file,'both chapter boundaries, retry, 10 levels and geometry',seen.size,'sprite regions')
  }
  await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
