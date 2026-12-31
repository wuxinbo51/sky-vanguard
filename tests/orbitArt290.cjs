// Freeze chapter IX at critical frames. The flight tests exercise real inputs.
// CHROMIUM_PATH=/path/to/chromium SKY_SHOTS=/tmp/sky node tests/orbitArt290.cjs
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
function scenes(){
 sound=musicOn=cloudEnabled=false;
 const proto=CanvasRenderingContext2D.prototype,depth=new Map(),arcs=[],strokes=[],lines=[],rotations=[],scales=[];
 let skies=0;
 for(const key of ['save','restore','arc','fillRect','lineTo','translate','ellipse','quadraticCurveTo','drawImage','stroke','bezierCurveTo','moveTo','rotate','scale']){
  const fn=proto[key];
  proto[key]=function(...a){
   if(key==='save'||key==='restore')depth.set(this,(depth.get(this)||0)+(key==='save'?1:-1));
   if(key==='arc')arcs.push(a);
   if(key==='lineTo')lines.push(a);
   if(key==='rotate')rotations.push(a[0]);
   if(key==='scale')scales.push(a);
   if(key==='stroke')strokes.push(this.lineWidth);
   if(key==='drawImage'&&this.canvas===$('horizon'))skies++;
   if(a.some(n=>typeof n==='number'&&!Number.isFinite(n)))throw Error('invalid '+key+' at '+level);
   return fn.apply(this,a)
  }
 }
 function checked(paint){
  const before=new Map(depth);arcs.length=lines.length=strokes.length=rotations.length=scales.length=0;
  const freeze=()=>JSON.stringify([time,p,ally,foes,base,missionObjects,kills,score,progress,orbit.snapshot()]);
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
  const e=foes.find(v=>v.ace),hunter=n===85,duel=orbit.boss;
  noteT=0;p.x=417;p.y=304;
  e.x=hunter?521:507;e.y=hunter?104:96;
  const initial=duel.view(),keys=Object.keys(initial).slice(0,duel.snapshot().length);
  const pack=v=>keys.map(k=>v[k]);
  window.pin=name=>{
   const gem=['wait','spark'].includes(name);
   const end=gem||['last','blue','gold','charge','finish','scatter'].includes(name);
   const open=['charge','open','sos','finish'].includes(name);
   const bounce=['rebound','miss','blue','gold','scatter'].includes(name);
   const stage=['first','warning'].includes(name)?1:name==='second'?2:hunter?2:3;
   const total=end&&!hunter?1:stage;
   const r=open||gem?total:['cross','third','heat','glow'].includes(name)?2:1;
   const side=r%2?-1:1;
   const live=+(name!=='sos'&&name!=='miss'&&name!=='scatter'&&(bounce||open)),blue=+(name==='blue');
   const hits=open||bounce||name==='dim'?0:3,cover=blue||+(name==='hold')*.72;
   const chain=live?r:name==='cross'||gem&&hunter?1:0;
   const wings=hunter?(chain===2?3:chain===1?1:0):0;
   const f=name==='first'?.1:name==='spark'?.85:name==='late'?.91:name==='charge'?.08:name==='sos'?.25:name==='warning'?.225:.46;
   const v={...initial,stage,ax:e.x,ay:e.y,start:time-f*3,end:time+3*(1-f),armed:time-f*3+.91,
    round:r,total,side,hits,turn:1,chain,live,wings,blue,cover,dim:+(name==='dim'),
    flags:chain-blue,holder:+!!cover,dashed:live-blue,receiver:live,stop:bounce||open?live?.54:1:0,
    mode:open?8:bounce?4:hunter?3:5,last:end?open?2:1:0,fin:open&&end?2:0,
    sosHits:name==='sos'?3:0,shift:time-3,guard:end&&open?time-f*3+.71:0};
   if(name==='rebound'&&hunter)v.bank=1;
   if(gem&&!hunter)v.ice0=1+228+(W+1)*253;
   if(name==='heat'||name==='glow')Object.assign(v,{trace:name==='heat'?1:2,chain:1,flags:+(name==='heat')});
   if(!duel.read(pack(v)))throw Error('invalid fixture '+name);
   e.hp=end?10:24;e.acePhase=stage;e.aceRecover=open?3*(1-f):0;
   const z=duel.view();
   Object.assign(p,name==='hold'?{x:z.moon.x,y:z.moon.y}:{x:417,y:304});
   hud();checked(draw);
   const at=r=>arcs.some(a=>a[2]===r),timer=r=>arcs.some(a=>a[2]===r&&a[3]===-Math.PI/2);
   if(!at(e.r))throw Error('missing heart');
   if(gem){
    if(name==='spark'&&(!z.spark||!at(13.6)))throw Error('missing blue diamond');
    if(name==='wait'&&(z.spark||!z.sparkIn||!timer(12)))throw Error('lost diamond countdown');
    if(!hunter){
     if(!at(86)||!arcs.some(([x,y,r])=>x===228&&y===253&&r===5.5))throw Error('frozen bullet or solar disc missing');
     const horizonDraws=skies;checked(draw);
     if(horizonDraws!==skies)throw Error('repeated eclipse sky repaint')
    }
   }
   if(name==='heat'&&(!z.heat||!rotations.includes(.48)))throw Error('lost hot corona');
   if(name==='glow'&&(!z.glow||!rotations.includes(-.28)||!at(51)))throw Error('lost reflected corona');
   if(name==='scatter'&&lines.filter(([x,y])=>x===36&&y===0).length!==6)throw Error('missing scatter vectors');
   if(hunter&&name==='cross'&&(!z.lean||!rotations.includes(.24*z.lean)))throw Error('lost bank on damaged side');
   if(hunter&&!end&&!bounce&&!open&&(!z.aimSide||!strokes.some(n=>Math.abs(n-4.4)<.001)))throw Error('blue blade guide');
   if(hunter&&name==='rebound'&&!scales.some(([x,y])=>x===.66&&y===.66))throw Error('lost reflected blade');
   if(!open&&!bounce){
    if(!at(26)||!at(hunter?43:42))throw Error('target outline');
    if(hunter){
     const q=z.path.at(-1);
     if(z.path.length!==25||!strokes.includes(62)||!arcs.some(a=>a[2]===31&&a[0]===q.x&&a[1]===q.y))throw Error('sweep radius');
     for(const p of z.path.slice(1))if(!lines.some(a=>a[0]===p.x&&a[1]===p.y))throw Error('incorrect trajectory')
    }else{
     if(!at(23)||!at(name==='dim'?64:46))throw Error('refuge size');
     if(cover&&!at(z.moon.r+6))throw Error('no charge on shelter');
     if(!cover&&name!=='dim'&&at(64))throw Error('expanded too soon')
    }
   }
   if(name==='sos'&&(!at(24)||!at(42)||timer(e.r+6)))throw Error('sos and invulnerable core');
   if(name==='charge'&&!timer(e.r+5))throw Error('lost charge');
   if(name==='open'&&!timer(e.r+6))throw Error('missing timer');
   if(live&&bounce&&!arcs.some(a=>a[0]===z.pulseX&&a[1]===z.pulseY))throw Error('missing impact')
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
   if(ms===170&&!salute.quiet&&!lines.some(([x,y])=>y===0&&Math.abs(x-227*(1-(1-ms/((hunter?793:917)*.61))**3))<.01))throw Error('impact beam');
   if(hunter&&!salute.quiet&&ms===799&&!arcs.some(a=>a[2]===661))throw Error('lost passage');
   if(hunter&&!salute.quiet&&ms===170&&rotations.filter(a=>a===-.427).length!==2)throw Error('missing crossing blades');
   if(hunter&&!salute.quiet&&ms===442&&arcs.filter(a=>a[0]===0&&a[1]===0&&a[2]>30&&a[2]<47).length<2)throw Error('missing sequential explosions');
   if(!hunter&&!salute.quiet&&ms===1024&&!arcs.some(a=>a[2]===94))throw Error('lost eclipse');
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
  for(const n of [81,82,83,84,86,87,88,89]){
   await p.evaluate(n=>district(n),n);
   await p.waitForFunction(()=>sceneReady());
   await p.evaluate(()=>cacheCheck());
   await shot(p,'sector-'+n)
  }
  for(const profile of ['full','lite','reduced'])for(const n of [85,90]){
   const reduce=profile==='reduced';
   await p.evaluate(flag=>setLite(flag),profile==='lite');
   await p.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'});
   await p.evaluate(v=>{fixture(v);pin('first')},n);await p.waitForFunction(()=>sceneReady());
   for(const name of n===85?
    ['first','second','warning','early','cross','late','miss','rebound','last','wait','spark','sos','charge','open','finish']:
    ['first','second','third','warning','dim','hold','heat','glow','late','miss','rebound','last','wait','spark','scatter','gold','blue','sos','charge','open','finish']){
    await p.evaluate(k=>pin(k),name);
    if(profile==='full')await shot(p,'orbit-cue-'+n+'-'+name)
   }
   await p.evaluate(()=>strike());
   for(const ms of n===85?[170,442,653,799,950,1200,1750,2160]:[170,370,681,865,1024,1278,1432,1941,2410,2690]){
    const [lead,limit,quiet,plate]=await p.evaluate(t=>at(t),ms);
    assert.equal(quiet,reduce);assert.equal(plate,quiet||ms>=lead);assert(lead<limit-1300);
    if(profile==='full')await shot(p,'orbit-cue-'+n+'-'+ms)
   }
   console.log('PASS',n,profile,'target radii, sweep and eclipse geometry, diamond cue, wing bank or frozen fan, victory and draw isolation')
  }
  await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
