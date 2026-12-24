// CHROMIUM_PATH=... node tests/controls191.cjs [campaign.html|mobile-offline/index.html]
// Fixtures are served in an isolated browser only. No network, real progress or production hooks.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright'),{loadImage,createCanvas}=require('@napi-rs/canvas');
const {load,file,play,checkFrame,tap,shot}=require('./android189.cjs');
const fixture={
 init:()=>{localStorage.setItem('sky-vanguard.campaign.v1',JSON.stringify({unlocked:3,selected:3}))},
 html:fs.readFileSync(file,'utf8').replace('function loop(t){',`
   window.inspectBattle=()=>({state,level,coopMode,ally:!!ally,sound,ctx:ac?.state,joy,fire,alt:p.alt,dash:p.dash,
    fired:shots.filter(o=>o.team==='player').length,energy:p.energy,hp:p.hp,base:base.hp,turrets:turrets.length,
    trigger:p.cd,note,repairMsg,elapsed:time,x:p.x,y:p.y});
   window.prepareDamage=(energy=11,hp=2,bhp=4)=>{
    p.energy=energy;p.hp=hp;base.hp=bhp;p.x=base.x-78;p.y=base.y;p.cd=0;hud()
   };
   function loop(t){`).replace('step(dt);traceCapture()', 'if(!window.holdPhysics)step(dt);traceCapture()')
};
const get=p=>p.evaluate(()=>window.inspectBattle());
const tools=['sound','full','pause','reportHud','exit'],skills=['fire','dash','height','heal','repair','turret'];
const press=(p,id)=>tap(p,'s21'+id);
async function checkIcons(p,installed){
 const rects=await p.evaluate(ids=>ids.map(id=>{
  const btn=document.getElementById('s21'+id);
  const {x,y,width,height}=btn.getBoundingClientRect();
  const hit=document.elementFromPoint(x+width/2,y+height/2);
  return {x,y,width,height,target:hit===btn||btn.contains(hit),label:btn.getAttribute('aria-label')||btn.textContent}
 }),tools.concat(skills));
 const img=await loadImage(await p.screenshot()),g=createCanvas(img.width,img.height).getContext('2d');g.drawImage(img,0,0);
 for(const [i,id] of tools.concat(skills).entries()){
  const {x,y,width:w,height:h,target,label}=rects[i];
  if(id==='full'&&installed){assert.equal(w,0);continue}
  assert(target&&w>16&&h>16&&label.length,id+' not tappable '+JSON.stringify(rects[i]));
  if(i>=tools.length)continue;
  const data=g.getImageData(x+w*.12,y+h*.12,w*.76,h*.76).data;
  let ink=0;
  for(let j=0;j<data.length;j+=4)if(data[j]>122&&data[j+1]>104)ink++;
  assert(ink>=10,id+' has no visible icon: '+ink)
 }
}
async function exercise(b,mode,w,h,ally){
 const {p,close}=await load(b,mode,file,fixture);
 const label=mode+'-'+w+'x'+h;
 try{
  await p.setViewportSize({width:w,height:h});
  // Simulate the missing toolbar image layer in the player's screenshot.
  await p.addStyleTag({content:'.hud button.tool,.hud button.tool:before{background-image:none!important}'});
  await play(p,ally?'ally':'solo');
  await checkFrame(p,w,h);
  const t=await get(p);assert.equal(t.level,3);assert.equal(t.ally,ally);
  await checkIcons(p,mode.endsWith('App'));await shot(p,label+'-play');
  console.log(label,'visible controls + hit targets OK');
  await p.waitForFunction(()=>window.inspectBattle().ctx==='running');
  await press(p,'sound');assert(!(await get(p)).sound);
  await checkIcons(p,mode.endsWith('App'));
  await press(p,'sound');assert((await get(p)).sound);
  if(mode==='native'){
   for(const v of [false,true]){
    await press(p,'full');
    await p.waitForFunction(v=>!!document.fullscreenElement===v&&document.getElementById('s21full').dataset.expanded===String(+v),v);
    await checkFrame(p,w,h);await checkIcons(p,false)
   }
  }
  await press(p,'pause');assert.equal((await get(p)).state,'paused');
  await press(p,'start');assert.equal((await get(p)).state,'play');
  await press(p,'reportHud');await p.locator('#s21tracePanel').waitFor();
  assert.equal((await get(p)).state,'paused');
  await press(p,'traceClose');await p.locator('#s21tracePanel').waitFor({state:'hidden'});
  await press(p,'start');assert.equal((await get(p)).state,'play');
  console.log(label,'mute / restore, fullscreen, pause / resume, records / back OK');
  // Stop time only while inspecting the exact cost and result of each tap.
  await p.evaluate(()=>{window.holdPhysics=true;window.prepareDamage(0)});
  await press(p,'repair');assert.match((await get(p)).repairMsg,/能量不足/);
  await press(p,'turret');assert.match((await get(p)).note,/还缺/);
  await press(p,'heal');assert.match((await get(p)).repairMsg,/还缺/);
  assert.equal((await get(p)).energy,0);
  await p.evaluate(()=>window.prepareDamage());
  await press(p,'repair');let result=await get(p);assert.deepEqual([result.base,result.energy],[5,8]);
  await press(p,'turret');result=await get(p);assert.deepEqual([result.turrets,result.energy],[1,4]);
  await press(p,'heal');result=await get(p);assert.deepEqual([result.hp,result.energy],[4,0]);
  await press(p,'height');assert.equal((await get(p)).alt,1);
  await press(p,'height');assert.equal((await get(p)).alt,0);
  await press(p,'dash');assert((await get(p)).dash>0);
  console.log(label,'support costs, insufficient energy, takeoff / landing, dash OK');
  const client=await p.context().newCDPSession(p);
  async function point(id,n){
   const a=await p.locator('#s21'+id).boundingBox();
   return {x:a.x+a.width/2,y:a.y+a.height/2,id:n}
  }
  const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  const j=await point('joy',1),trigger=await point('fire',2);
  await send('touchStart',j);
  const moved={...j,[w>h?'x':'y']:(w>h?j.x:j.y)+31};
  await send('touchMove',moved);
  await send('touchStart',moved,trigger);
  result=await get(p);
  assert(result.fire&&result.joy[0]>.5&&result.trigger>0&&result.fired>0,'simultaneous steering and shooting');
  await send('touchEnd');result=await get(p);assert(!result.fire);assert.deepEqual(result.joy,[0,0]);
  console.log(label,'joystick + firing, release OK');
  const both=async id=>{
   await send('touchStart',j);await send('touchStart',j,await point(id,2));await send('touchEnd')
  };
  await p.evaluate(()=>window.prepareDamage(16,1,3));
  await both('repair');await both('turret');
  result=await get(p);
  assert.deepEqual([result.base,result.turrets,result.energy],[4,2,9],'secondary finger support actions');
  await both('sound');assert(!(await get(p)).sound);await both('sound');assert((await get(p)).sound);
  await both('pause');assert.equal((await get(p)).state,'paused');await press(p,'start');
  await both('reportHud');await p.locator('#s21tracePanel').waitFor();
  await press(p,'traceClose');await press(p,'start');
  await p.evaluate(()=>window.prepareDamage(12,1,3));
  const held=await point('heal',1);
  await send('touchStart',held);await p.waitForTimeout(650);await send('touchEnd');
  result=await get(p);assert.deepEqual([result.hp,result.energy],[3,8],'one long press charged twice');
  await p.evaluate(()=>window.prepareDamage(12,1,3));
  await press(p,'heal');await press(p,'heal');
  result=await get(p);assert.deepEqual([result.hp,result.energy],[4,4],'lost a distinct second tap');
  const cancel=await point('repair',1);
  await send('touchStart',cancel);await send('touchCancel');
  assert.equal((await get(p)).base,3);
  await send('touchStart',cancel);await send('touchMove',{...cancel,x:w/2,y:h/2});await send('touchEnd');
  assert.equal((await get(p)).base,3);
  console.log(label,'secondary finger support, audio, pause, replay, long press, rapid healing and cancellation OK');
  await p.evaluate(()=>window.holdPhysics=false);
  await press(p,'exit');await p.locator('#s21allyMode').waitFor();
  assert.equal((await get(p)).state,'ready');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sky-vanguard.campaign.v1')).selected),3);
  console.log(label,'exit and selected stage OK')
 }catch(e){await shot(p,label+'-error');console.error(label,await get(p));throw e}
 finally{await close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage']});
 try{
  for(const test of [['native',812,393,true],['portrait',393,812,false],['androidApp',854,393,true],['apple',393,852,true]]){
   if(!process.env.SKY_CASES||process.env.SKY_CASES.split(',').includes(test[0]))await exercise(b,...test)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
