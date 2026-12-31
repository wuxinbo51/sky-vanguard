// Freeze chapter VIII at critical frames. The flight tests exercise real inputs.
// CHROMIUM_PATH=/path/to/chromium SKY_SHOTS=/tmp/sky node tests/forgeArt280.cjs
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
function scenes(){
 sound=musicOn=cloudEnabled=false;
 const proto=CanvasRenderingContext2D.prototype,depth=new Map(),arcs=[],rects=[],bends=[],lines=[];
 let skies=0;
 for(const key of ['save','restore','arc','fillRect','lineTo','translate','ellipse','quadraticCurveTo','drawImage']){
  const fn=proto[key];
  proto[key]=function(...a){
   if(key==='save'||key==='restore')depth.set(this,(depth.get(this)||0)+(key==='save'?1:-1));
   if(key==='arc')arcs.push(a);
   if(key==='lineTo')lines.push(a);
   if(key==='quadraticCurveTo')bends.push(a);
   if(key==='drawImage'&&this.canvas===$('horizon'))skies++;
   if(key==='fillRect')rects.push(a);
   if(a.some(n=>typeof n==='number'&&!Number.isFinite(n)))throw Error('invalid '+key+' at '+level);
   return fn.apply(this,a)
  }
 }
 function checked(paint){
  const before=new Map(depth);arcs.length=rects.length=lines.length=bends.length=0;
  const freeze=()=>JSON.stringify([time,p,ally,foes,base,missionObjects,kills,score,progress,forge.snapshot()]);
  const key=freeze();paint();
  if(freeze()!==key)throw Error('render wrote combat or progress state');
  for(const [ctx,n] of depth)if(n!==(before.get(ctx)||0))throw Error('unbalanced draw')
 }
 window.sceneReady=()=>worldArt.active&&sky24.tiled;
 window.setLite=worldArt.detail;
 window.district=n=>{
  clearDebrief();state='play';level=n;link=null;coopMode=false;reset();clearTouch();
  $('overlay').style.display='none';modeUI();time=4.4;noteT=0;
  hud();checked(draw)
 };
 window.cacheCheck=()=>{
  checked(draw);
  const start=skies;time+=.5;checked(draw);
  if(skies!==start)throw Error('horizon repainted at '+level)
 };
 window.fixture=n=>{
  clearDebrief();state='play';level=n;link=null;coopMode=false;reset();clearTouch();
  $('overlay').style.display='none';modeUI();time=83;kills=spawned=N-1;
  for(const o of missionObjects)o.done=true;
  spawn(468);
  const e=foes.find(v=>v.ace),press=n===75,duel=forge.boss;
  noteT=0;p.x=417;p.y=304;
  e.x=press?570:561;e.y=press?105:101;
  const initial=duel.view(),keys=Object.keys(initial).slice(0,duel.snapshot().length);
  const pack=v=>keys.map(k=>v[k]);
  window.pin=name=>{
   const end=['last','blue','gold','charge','open','early','finish'].includes(name);
   const stage=name==='first'?1:name==='second'?2:press?2:3;
   const total=end&&!press?1:stage;
   const r=name==='reverse'?2:['charge','open','sos','finish'].includes(name)?total:1;
   const side=r===2?1:-1;
   const v={...initial,mode:press?3:5,kind:press?3:5,stage,shift:time-4,
    turn:1,round:r,total,side,hits:press?3:2,start:time-1.5,armed:time-.4,end:time+1.5,last:+end};
   if(press)Object.assign(v,{x:468+side*(end?131:112),y:end?211:stage===1?223:r===1?190:253});
   else{
    const angle=end?.24:stage===1?.39:r===2?-.17:r===3?.44:.28;
    Object.assign(v,{x:468+side*126*Math.cos(angle),y:213+126*Math.sin(angle)})
   }
   if(name==='warning'||name==='pair'||name==='early'){
    Object.assign(v,{armed:time+.83});
    if(!press)Object.assign(v,{echoCount:name==='pair'?2:1,echoAt:time+.61,ex:469,ey:282,ex2:570,ey2:192})
   }
   if(name==='closing')v.end=time+.12;
   if(name==='impact')Object.assign(v,{mode:4,hits:0});
   if(['gold','blue','rebound'].includes(name)){
    const q=name==='blue';
    Object.assign(v,{mode:4,hits:0,live:1,chain:1,dashed:1,flags:1,receiver:1,blue:+q,
     flash:time-.24,fx:q?936-v.x:v.x,fy:v.y})
   }
   if(name==='sos')Object.assign(v,{mode:8,hits:0,sosHits:press?1:2,start:time-.88});
   if(['charge','open','finish'].includes(name)){
    Object.assign(v,{mode:8,last:2,fin:2,hits:0,live:1,chain:r,flags:r,dashed:1,receiver:1,
     blue:+(!press&&name!=='finish'),bonus:8,guard:time-.1});
    if(name==='charge')Object.assign(v,{start:time-.32,guard:time+.17})
   }
   if(!duel.read(pack(v)))throw Error('invalid fixture '+name);
   e.hp=end?9:24;e.acePhase=stage;
   hud();checked(draw);
   const at=r=>arcs.some(a=>a[2]===r),z=duel.view();
   if(!at(e.r))throw Error('missing heart');
   if(v.hits&&(!at(26)||!at(41)))throw Error('target outline');
   if(v.hits&&press){
    const length=Math.hypot(z.aX-z.bX,z.aY-z.bY);
    if(!arcs.some(a=>a[2]===37&&a[0]===length))throw Error('jaw extent')
   }
   if(v.hits&&!press){
    const length=Math.hypot(z.cx-z.x,z.cy-z.y);
    if(!at(126)||!arcs.some(a=>a[2]===27&&Math.abs(a[0]-length)<1e-7))throw Error('clock extent');
    if(z.fork&&arcs.filter(a=>a[2]===41).length<2)throw Error('missing rewind');
    for(const q of z.echoes)if(!arcs.some(a=>a[2]===51&&a[0]===q.x&&a[1]===q.y))throw Error('lost echo')
   }
   if(name==='sos'&&(!at(24)||!at(42)||at(e.r+6)))throw Error('sos and invulnerable core');
   if(name==='charge'&&!at(e.r+5))throw Error('lost charge');
   if(name==='blue'&&(!z.fork||!z.blue))throw Error('wrong reversal');
   if(name==='open'&&!at(e.r+6))throw Error('missing timer');
  };
  window.strike=()=>{
   const hit={...duel.view(),mode:0,bonus:0,strikeX:p.x,strikeY:p.y};
   if(!duel.read(pack(hit)))throw Error('strike frame');
   e.hp=0;e.hitDir=-.86;kill(e,'player');
   if(state!=='win'||!salute.shot)throw Error('strike');
   clearTimeout(wrapTimer)
  };
  window.at=ms=>{
   checked(()=>drawSalute(salute.start+ms));
   if(ms===170&&!salute.quiet&&!lines.some(([x,y])=>y===0&&Math.abs(x-240*(1-(1-ms/((press?756:734)*.64))**3))<.01))throw Error('impact beam');
   if(press&&!salute.quiet&&ms===799&&!arcs.some(a=>a[2]===86))throw Error('lost furnace');
   if(!press&&!salute.quiet&&ms===1024&&!arcs.some(a=>a[2]===85))throw Error('lost dawn');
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
  for(const n of [71,72,73,74,76,77,78,79]){
   await p.evaluate(n=>district(n),n);
   await p.waitForFunction(()=>sceneReady());
   await p.evaluate(()=>cacheCheck());
   await shot(p,'foundry-'+n)
  }
  for(const profile of ['full','lite','reduced'])for(const n of [75,80]){
   const reduce=profile==='reduced';
   await p.evaluate(flag=>setLite(flag),profile==='lite');
   await p.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'});
   await p.evaluate(v=>{fixture(v);pin('first')},n);await p.waitForFunction(()=>sceneReady());
   for(const name of n===75?
    ['first','second','warning','reverse','closing','impact','rebound','last','sos','charge','open','finish']:
    ['first','second','warning','pair','reverse','closing','impact','rebound','last','early','gold','blue','sos','charge','open','finish']){
    await p.evaluate(k=>pin(k),name);
    if(profile==='full')await shot(p,'forge-cue-'+n+'-'+name)
   }
   await p.evaluate(()=>strike());
   for(const ms of n===75?[170,442,799,1200]:[170,370,681,865,1024,1278,1432,1941]){
    const [lead,limit,quiet,plate]=await p.evaluate(t=>at(t),ms);
    assert.equal(quiet,reduce);assert.equal(plate,quiet||ms>=lead);assert(lead<limit-1300);
    if(profile==='full')await shot(p,'forge-cue-'+n+'-'+ms)
   }
   console.log('PASS',n,profile,'target radii, press and clock geometry, victory and draw isolation')
  }
  await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
