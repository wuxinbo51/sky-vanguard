// Freeze chapter VII at critical frames. The flight tests exercise real inputs.
// CHROMIUM_PATH=/path/to/chromium SKY_SHOTS=/tmp/sky node tests/neonArt270.cjs
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
function scenes(){
 sound=musicOn=cloudEnabled=false;
 const proto=CanvasRenderingContext2D.prototype,depth=new Map(),arcs=[],rects=[];
 for(const key of ['save','restore','arc','fillRect','lineTo','translate','ellipse']){
  const fn=proto[key];
  proto[key]=function(...a){
   if(key==='save'||key==='restore')depth.set(this,(depth.get(this)||0)+(key==='save'?1:-1));
   if(key==='arc')arcs.push(a);
   if(key==='fillRect')rects.push(a);
   if(a.some(n=>typeof n==='number'&&!Number.isFinite(n)))throw Error('invalid '+key+' at '+level);
   return fn.apply(this,a)
  }
 }
 function checked(paint){
  const before=new Map(depth);arcs.length=rects.length=0;
  const freeze=()=>JSON.stringify([time,p,ally,foes,base,missionObjects,kills,score,progress,neon.snapshot()]);
  const key=freeze();paint();
  if(freeze()!==key)throw Error('render wrote combat or progress state');
  for(const [ctx,n] of depth)if(n!==(before.get(ctx)||0))throw Error('unbalanced draw')
 }
 window.sceneReady=()=>worldArt.active&&sky24.tiled;
 window.fixture=n=>{
  clearDebrief();state='play';level=n;link=null;coopMode=false;reset();clearTouch();
  $('overlay').style.display='none';modeUI();time=83;kills=spawned=N-1;
  for(const o of missionObjects)o.done=true;
  spawn(468);
  const e=foes.find(v=>v.ace),racer=n===65,duel=neon.boss;
  noteT=0;p.x=417;p.y=304;
  e.x=racer?326:584;e.y=racer?104:116;e.acePhase=racer?2:3;e.hp=24;
  const initial=duel.view(),keys=Object.keys(initial).slice(0,duel.snapshot().length);
  window.pin=name=>{
   const v={...initial,mode:racer?3:6,shift:time-3,stage:e.acePhase,total:e.acePhase,
    turn:3,round:1,side:-1,x:racer?326:304,y:racer?237:235,hits:racer?1:2,start:time-1,end:time+1};
   if(name==='lights'||name==='cars')Object.assign(v,{mode:name==='lights'?4:5,live:1,chain:1,hits:0});
   if(name==='miss')Object.assign(v,{mode:5,hits:0});
   if(name==='outer'||name==='safe')Object.assign(v,{mode:7,x:542,side:1,round:2});
   if(name==='safe')Object.assign(v,{chain:1,hits:0,live:1});
   if(name==='tower'||name==='arc')Object.assign(v,{mode:9,last:1,total:1,x:346,y:251,tx:590,ty:251});
   if(name==='arc')Object.assign(v,{start:time-1.69,end:time+1.48,hits:0,live:1,chain:1});
   if(name==='rescue')Object.assign(v,{mode:8,round:v.total,sosHits:racer?1:2,hits:0});
   if(name==='open'){
    Object.assign(v,{mode:8,last:2,total:1,fin:2,hits:0,live:1,chain:1,flags:1,overtook:1,bonus:7});
    if(!racer)Object.assign(v,{x:346,y:251,tx:590,ty:251})
   }
   if(!duel.read(keys.map(k=>v[k])))throw Error('invalid fixture '+name);
   e.hp=v.last?8:24;
   hud();checked(draw);
   const at=r=>arcs.some(a=>a[2]===r);
   if(!at(e.r))throw Error('missing heart');
   if(v.hits&&!at(v.mode===3?29:26))throw Error('missing shot target');
   if(v.hits&&!at(44))throw Error('missing dash radius');
   if([6,7].includes(v.mode)&&!arcs.some(([x,y,r])=>x===468&&y===243&&r===122))throw Error('bad grid');
   if(name==='rescue'&&(!at(24)||!at(42)))throw Error('bad rescue');
   if(name==='safe'&&!at(48))throw Error('bad charge');
   if(name==='arc'&&(!at(47)||Math.abs(duel.view().pulseY-173)>.001))throw Error('bad spark');
   if(v.mode===5&&rects.filter(a=>a[2]===118&&a[3]===34).length!==3)throw Error('missing cars')
  };
  window.strike=()=>{e.hp=0;e.hitDir=-.86;kill(e,'player');if(state!=='win'||!salute.shot)throw Error('strike');clearTimeout(wrapTimer)};
  window.at=ms=>{
   checked(()=>drawSalute(salute.start+ms));
   if(!racer&&!salute.quiet&&ms===1024&&!arcs.some(a=>a[2]===62))throw Error('missing dawn');
   return [salute.lead,salute.limit,salute.quiet,!!salute.plate]
  }
 }
}
const html=fs.readFileSync(file,'utf8').replace('function loop(t){',()=>';('+scenes.toString()+')();function loop(t){if(state!=="ready")return;')
 .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();')
 .replace(/<script src="sky-rank\.js[^>]+><\/script>/,'');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-accelerated-2d-canvas','--no-sandbox']});
 try{
  const {p,close}=await load(browser,file.includes('mobile-offline')?'portrait':'appleApp',file,{html,init:()=>{}});
  await p.waitForFunction(()=>!!window.fixture);
  if(!file.includes('mobile-offline'))await p.setViewportSize({width:936,height:432});
  for(const reduce of [false,true])for(const n of [65,70]){
   await p.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'});
   await p.evaluate(v=>{fixture(v);pin('aim')},n);await p.waitForFunction(()=>sceneReady());
   for(const name of n===65?['aim','lights','cars','miss','rescue','open']:['inner','outer','safe','tower','arc','rescue','open']){
    await p.evaluate(k=>pin(k),name);
    if(!reduce)await shot(p,'neon-cue-'+n+'-'+name)
   }
   await p.evaluate(()=>strike());
   for(const ms of n===65?[160,442,799,1200]:[170,370,681,1024,1278,1432,1941]){
    const [lead,limit,quiet,plate]=await p.evaluate(t=>at(t),ms);
    assert.equal(quiet,reduce);assert.equal(plate,quiet||ms>=lead);assert(lead<limit-1300);
    if(!reduce)await shot(p,'neon-cue-'+n+'-'+ms)
   }
   console.log('PASS',n,reduce?'reduced':'animated','target radii, race and relay geometry, victory and draw isolation')
  }
  await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
