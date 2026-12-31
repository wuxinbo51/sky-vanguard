// Browser fixtures for the end of both chapter VI duels and the victory camera.
// Companion combat tests exercise actual inputs. These fixtures pin the clock.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
function scenes(){
 sound=musicOn=cloudEnabled=false;
 const proto=CanvasRenderingContext2D.prototype,save=proto.save,restore=proto.restore,arc=proto.arc,depth=new Map();
 const radii=[];
 proto.arc=function(...args){radii.push(args[2]);return arc.apply(this,args)};
 proto.save=function(){depth.set(this,(depth.get(this)||0)+1);return save.call(this)};
 proto.restore=function(){depth.set(this,(depth.get(this)||0)-1);return restore.call(this)};
 function checked(paint){
  const before=new Map(depth);
  const freeze=()=>JSON.stringify([score,time,level,progress,kills,tide.snapshot()]);
  const state=freeze();paint();if(freeze()!==state)throw Error('draw wrote combat or progress state');
  for(const [ctx,n] of depth)if(n!==(before.get(ctx)||0))throw Error('unbalanced draw');
 }
 window.curtainReady=()=>worldArt.active&&sky24.tiled;
 window.fixture=n=>{
  clearDebrief();state='play';level=n;link=null;coopMode=false;reset();clearTouch();
  $('overlay').style.display='none';modeUI();time=83;kills=spawned=N-1;
  for(const o of missionObjects)o.done=true;
  spawn(468);const e=foes.find(v=>v.ace);
  noteT=0;e.x=level===55?572:530;e.y=level===55?136:157;e.hp=9;e.acePhase=level===55?2:3;
  p.x=407;p.y=266;
  window.pin=(name)=>{
   const sample=tide.boss.view(),now=time;
   Object.assign(sample,{mode:n===60?9:4,last:1,live:0,stage:e.acePhase,shift:now-3,hits:n===60?2:0,armed:n===55?1:0,
    start:now-1,end:now+1,ax:e.x,ay:e.y,bx:425,by:308,x:363,y:246,tx:n===55?370:573,ty:n===55?183:246});
   if(name==='parry'){Object.assign(sample,{mode:5,px:440,py:279,pulse:now-.12,parry:1,armed:2});e.x=441;e.y=281}
   if(name==='gold'||name==='blue')Object.assign(sample,{mode:8,fin:name==='gold'?2:1,last:2,hits:0,armed:0,bonus:9,start:now-.18,end:now+1.7});
   const keys=Object.keys(sample).slice(0,tide.boss.snapshot().length);
   if(!tide.boss.read(keys.map(k=>sample[k])))throw Error('invalid fixture '+name);
   e.dir=angle(e,{x:425,y:308});hud();radii.length=0;checked(draw);
   if(name==='shrines'&&(radii.filter(r=>r===44).length<2||radii.filter(r=>r===24).length<4))throw Error('missing bridge or dash ring');
   const parry=22+59*(1-.76**3);
   if(name==='parry'&&!quietSignals.matches&&!radii.some(r=>Math.abs(r-parry)<.01))throw Error('missing contact burst')
  };
  window.strike=()=>{e.hp=0;e.hitDir=-.86;kill(e,'player');if(state!=='win'||!salute.shot)throw Error('strike');clearTimeout(wrapTimer)};
  window.at=ms=>{
   radii.length=0;checked(()=>drawSalute(salute.start+ms));
   if(n===60&&!salute.quiet&&ms===363&&![38,45,54].every(r=>radii.includes(r)))throw Error('missing palace crest');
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
  for(const reduce of [false,true])for(const n of [55,60]){
   await p.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'});
   await p.evaluate(v=>{fixture(v);pin('aim')},n);await p.waitForFunction(()=>curtainReady());
   for(const name of n===55?['aim','parry']:['shrines','blue','gold']){
    await p.evaluate(k=>pin(k),name);
    if(!reduce)await shot(p,'curtain-'+n+'-'+name)
   }
   await p.evaluate(()=>strike());
   for(const ms of n===55?[170,365,610,766]:[150,363,487,607,784,940,1060,1198,1352]){
    const [lead,limit,quiet,plate]=await p.evaluate(t=>at(t),ms);
    assert.equal(quiet,reduce);assert.equal(plate,quiet||ms>=lead);assert(lead<limit-1300);
    if(!reduce)await shot(p,'curtain-'+n+'-'+ms)
   }
   console.log('PASS',n,reduce?'reduced':'animated','telegraph and end sequence')
  }
  await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
