// Focused in-browser checks of third-chapter prompt priority and tap clearance.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {load,file,shot}=require('./android189.cjs');
function hooks(){
 sound=musicOn=cloudEnabled=false;
 window.previewMedal=()=>{
  level=25;link=null;coopMode=false;state='play';reset();clearTouch();
  missionObjects.forEach(o=>o.done=true);kills=spawned=N-1;spawn(468);
  const e=foes[0];e.acePhase=2;polar.trap(e);time+=2.4;polar.pulse(p);
  if(!polar.achieved())throw Error('missing counter');
  foes=[];kills=N;finish(true);$('rRank').hidden=false;clearTimeout(wrapTimer);delete $('overlay').dataset.wrap;resultReadyAt=0
 };
 window.trialScreen=()=>[level,state,kills,polar.achieved(),progress.medals[level]?.includes('完美反击')];
 window.signalReady=()=>polar.ready&&worldArt.active&&bplus.masonry;
 window.previewSignal=n=>{
  clearDebrief();state='play';level=n;link=null;coopMode=false;reset();clearTouch();
  $('overlay').style.display='none';modeUI();time=7;noteT=0;
  if(n===22||n===28){secondary.hp=2;base.shield=secondary.shield=1.9}
  if(n===25){
   missionObjects.forEach(o=>o.done=true);spawned=kills=N-1;spawn(468);
   const boss=foes[0];boss.acePhase=2;boss.y=228;p.y=190;polar.trap(boss);time+=2.1
  }
  if(n===29){
   const site=missionObjects[0];strike={x:site.x+52,y:site.y+40,at:time+.4};
   floatText(site,'设施受损','#ffd3a2')
  }
  if(n===30){
   base.hp=3;p.energy=20;missionObjects.forEach(o=>o.done=true);spawned=kills=N-1;spawn(468);
   const boss=foes[0];boss.introAt=0;boss.iceStage=2;boss.y=106;
   if(!polar.startTurn(boss,1))throw Error('Missing counter')
  }
  hud();
  const labels=[],write=g.fillText,stage=document.getElementById('battleStage'),controls=stage.skyPads;
  const footprint=()=>controls.map(a=>[a.el.id,a.x,a.y,a.r]);
  const before=footprint();
  const mat=g.getTransform().inverse();
  g.fillText=function(str,x,y,...args){
   const q=mat.multiply(this.getTransform()).transformPoint({x,y});
   labels.push([str,q.x,q.y]);
   return write.call(this,str,x,y,...args)
  };
  try{draw()}finally{g.fillText=write}
  return {before,after:footprint(),labels}
 }
}
const html=fs.readFileSync(file,'utf8').replace('function loop(t){',()=>';('+hooks.toString()+')();function loop(t){if(state!=="ready")return;')
 .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();')
 .replace(/<script src="sky-rank\.js[^>]+><\/script>/,'');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [mode,w,h] of [['appleApp',393,852],['appleApp',844,390],['portrait',360,800],['portrait',812,375]]){
   const {p,close}=await load(b,mode,file,{html,init:()=>{}});
   await p.setViewportSize({width:w,height:h});
   await p.waitForFunction(()=>!!window.previewSignal);
   await p.waitForTimeout(350);
   await p.evaluate(()=>window.previewSignal(22));
   await p.waitForFunction(()=>window.signalReady());
   for(const n of [22,25,28,29,30]){
    const {before,after,labels}=await p.evaluate(n=>window.previewSignal(n),n);
    assert.deepEqual(before,after);assert(before.length>3);
    const count=re=>labels.filter(([s])=>re.test(s)).length;
    if(n===22||n===28){
     assert.equal(count(/^[左右]塔 /),2);assert.equal(count(/^护盾 1\.9s/),2);
     for(const [s,x,y] of labels.filter(([s])=>/^[左右]塔 |^护盾 1\.9s/.test(s))){
      for(const [id,cx,cy,r] of after){
       const dx=Math.max(0,Math.abs(cx-x)-34),dy=Math.max(0,Math.abs(cy-(y-5))-7);
       assert(Math.hypot(dx,dy)>r-17,JSON.stringify({n,w,h,s,x,y,id,cx,cy,r}))
      }
     }
    }else if(n===25){
     assert.equal(count(/双翼合围.*完美反击/),1);assert.equal(count(/进入修复范围|基地修复区/),0)
    }else if(n===29){
     assert.equal(count(/^轰炸 0\.4s/),1);assert.equal(count(/设施受损/),0)
    }else{
     assert.equal(count(/^低空反击|保持低空/),1);assert.equal(count(/点击修复|进入修复范围|基地修复区/),0)
    }
    await shot(p,'priority-'+mode+'-'+w+'-'+n)
   }
   await p.evaluate(()=>window.previewMedal());
   const zone=p.locator('#s21rZone'),button=p.locator('#s21rReplay');
   assert(await zone.isVisible());assert.match(await zone.textContent(),/完美反击/);
   assert(await button.isVisible());assert.match(await button.textContent(),/再战本关/);
   await p.waitForTimeout(300);await shot(p,'reward-'+mode+'-'+w);
   const boxes=await p.evaluate(()=>['s21campaignMenu','s21rReplay','s21rRank','s21rMore','s21start'].map(id=>{
    const {x,y,width,height}=document.getElementById(id).getBoundingClientRect();return [id,x,y,x+width,y+height]
   }));
   for(const [key,x,y,r,b] of boxes)for(const [other,X,Y,R,B] of boxes)if(key!==other)assert(Math.min(r,R)-Math.max(x,X)<.5||Math.min(b,B)-Math.max(y,Y)<.5,JSON.stringify({mode,w,key,other,boxes}));
   await button.tap({timeout:4500});await p.locator('#s21overlay').waitFor({state:'hidden',timeout:3000});
   assert.deepEqual(await p.evaluate(()=>window.trialScreen()),[25,'play',0,false,true]);
   console.log('PASS',mode,w,h,'tower clearance, strike countdown, counter label and touch geometry');
   await close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
