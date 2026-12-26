// node tests/fleet200.cjs [campaign.html | mobile-offline/index.html]
// Local fixture only. No external accounts, saves, score uploads or live team sessions.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {load,file,checkFrame,play,tap}=require('./android189.cjs');
const source=fs.readFileSync(file,'utf8');
const html=source.replace('function loop(t){',()=>`
 window.flightLab={
  state:()=>[state,level,time,score,coopMode,p.tier],
  win:()=>{kills=N;score=2222;time=105.7;finish(true,'演练')},
  lobby:()=>campaignMenu()
 };
 function loop(t){`).replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();');
const touch=(p,css)=>p.locator(css).tap({timeout:4200}),txt=(p,s)=>p.locator(s).innerText();
const saved=p=>p.evaluate(()=>['sky-vanguard.campaign.v1','sky-vanguard.campaign.v1.online','sky-vanguard.playtest.v1'].map(k=>localStorage.getItem(k)));
const current=p=>p.evaluate(()=>flightLab.state());
async function inFrame(p,selector){
 const bad=await p.evaluate(q=>[...document.querySelectorAll(q)].filter(b=>{
  if(!b.offsetWidth)return false;
  const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  return r.x<-.5||r.y<-.5||r.bottom>innerHeight+.5||r.right>innerWidth+.5||
   (!b.disabled&&!b.contains(document.elementFromPoint(x,y)))||b.scrollWidth>b.clientWidth+2||parseFloat(getComputedStyle(b).fontSize)>b.clientHeight+1
 }).map(b=>[b.id||b.outerHTML.slice(0,60),b.clientWidth,b.scrollWidth,b.clientHeight,b.scrollHeight]),selector);
 assert.deepEqual(bad,[],'controls clipped, covered or overflowing '+JSON.stringify(bad))
}
async function waitArt(p,key){
 await p.waitForFunction(k=>document.querySelector('#skyPort').style.getPropertyValue('--fp-'+k).includes('.webp'),key)
}
async function checkDisplay(p,i){
 const plate='flying'+Math.floor(i/4);
 await waitArt(p,plate);
 await waitArt(p,'portraits');
 const shown=await p.evaluate(()=>{
  const model=document.querySelector('.fpModel'),preview=document.querySelector('.fpPreview');
  const style=getComputedStyle(model),showing=el=>el.offsetWidth>0;
  return {
   name:document.querySelector('.fpFile h2').textContent,
   profile:document.querySelector('.fpSkill').textContent,
   art:style.backgroundImage,pos:style.backgroundPosition,grid:style.backgroundSize,
   hidden:!showing(preview)&&!showing(document.querySelector('.fpWaiting')),
   rendered:showing(model),drag:typeof document.querySelector('.fpInspect').onpointerdown,
   extra:document.querySelectorAll('#fpView,#fpTest,#fpSky,#fpBurst,.fpSpin,.fpRing,.isTop,.fpRotatable').length,
   old:performance.getEntriesByType('resource').filter(r=>/(fleet200|range201|rift200)\.webp/.test(r.name)).length
  }
 });
 assert.equal(shown.extra,0);assert.equal(shown.old,0);assert.equal(shown.rendered,true);assert.equal(shown.hidden,true);
 assert.notEqual(shown.drag,'function');assert.ok(shown.art.includes(plate+'201.webp'));
 assert.equal(shown.pos,(i%2*100)+'% '+(Math.floor(i%4/2)*100)+'%');
 assert.equal(shown.grid,i>=12?'200% 100%':'200% 200%');
 assert.match(shown.profile,/机体档案.{8}/);assert.doesNotMatch(shown.profile,/undefined|试飞/);
 assert.doesNotMatch(await txt(p,'#skyPort'),/试飞|俯视|旋转/);
 return shown
}
async function first(b){
 const {p,close}=await load(b,'appleApp',file,{html,init:()=>{localStorage.setItem('sky-vanguard.fleet.v1','bad-json')}});
 await checkFrame(p,393,854);
 assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>/((fleet|docks|rift|orbs)200|(flying\d|portraits|aerie\d|range|atrium)201)\.webp/.test(r.name))),false);
 await inFrame(p,'#fleetNav button,#s21modeSelect button,#s21route');
 const before=await saved(p);
 await tap(p,'fleetHangar');assert.match(await txt(p,'#fpStat'),/1 \/ 14/);
 await checkDisplay(p,0);await inFrame(p,'#skyPort button');
 assert.equal(await p.locator('#fpPin').isEnabled(),true);await tap(p,'fpPin');
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sky-vanguard.fleet.v1')).pin),0);
 assert.equal(await p.locator('#fpPin').isDisabled(),true);
 await touch(p,'[data-wing="4"]');await checkDisplay(p,4);assert.equal(await p.locator('#fpPin').count(),0);
 assert.match(await txt(p,'.fpLog'),/19/);await tap(p,'fpLocate');
 assert.equal(await p.locator('#fpEnter').isDisabled(),true);assert.equal(await p.locator('[data-mode=fog]').count(),9);
 await tap(p,'fpTab1');assert.match(await txt(p,'#fpBody h2'),/停机坪/);
 await touch(p,'[data-step="4"]');assert.match(await txt(p,'.fpLog'),/100/);
 await inFrame(p,'#skyPort button');await tap(p,'fpBack');
 assert.deepEqual(await saved(p),before);
 await play(p);assert.deepEqual((await current(p)).slice(0,2),['play',1]);assert.equal(await p.locator('#fleetNav').isVisible(),false);await close()
}
async function mixed(b){
 const {p,close}=await load(b,'appleApp',file,{html,init:()=>{
  const k='sky-vanguard.campaign.v1',cleared={},coopCleared={};
  for(let n=1;n<=20;n++)if(n!==19)(n%2?cleared:coopCleared)[n]={score:700+n,bestTime:57};
  localStorage.setItem(k,JSON.stringify({selected:11,unlocked:21,cleared,coopCleared}));
  localStorage.setItem(k+'.online',JSON.stringify({wins:{19:true,20:true}}))
 }});
 await checkFrame(p,393,854);
 const before=await saved(p),old=await current(p);
 await tap(p,'fleetHangar');await waitArt(p,'docks');assert.match(await txt(p,'#fpStat'),/6 \/ 14/);
 assert.match(await txt(p,'#fpBody h2'),/翡翠龙王/);assert.match(await txt(p,'.fpLog'),/双机.*联机/);
 await touch(p,'[data-wing="4"]');assert.match(await txt(p,'.fpLog'),/联机/);
 await tap(p,'fpPin');
 const selected=await checkDisplay(p,4);
 assert.match(selected.name,/赤隼改装机/);assert.equal(await p.locator('#fpPin').isDisabled(),true);
 const grip=await p.locator('.fpInspect').boundingBox();
 await p.mouse.move(grip.x+50,grip.y+40);await p.mouse.down();await p.mouse.move(grip.x+50,grip.y+180);await p.mouse.up();
 assert.deepEqual(await checkDisplay(p,4),selected);await inFrame(p,'#skyPort button');
 await p.keyboard.press('Escape');assert.equal(await p.locator('#skyPort').isVisible(),false);await tap(p,'fleetHangar');
 await touch(p,'[data-wing="4"]');await checkDisplay(p,4);
 await tap(p,'fpTab1');assert.match(await txt(p,'#fpBody h2'),/翡翠母舰/);
 assert.equal(await p.locator('.fpDeck [data-dock]').first().getAttribute('data-dock'),'4');
 assert.equal(await p.locator('[data-prize][data-locked=false]').count(),2);
 await touch(p,'[data-prize="1"]');await waitArt(p,'orbs');assert.match(await txt(p,'.fpJump'),/翡翠秘境/);
 assert.equal(await p.locator('[data-mode=free]').count(),2);
 await tap(p,'fpSail');
 assert.ok(await p.evaluate(()=>!!document.getElementById('fpShip').getAnimations().length));
 await inFrame(p,'#skyPort button');await tap(p,'fpBack');
 assert.deepEqual(await saved(p),before);assert.deepEqual(await current(p),old);
 await p.reload();await tap(p,'fleetDock');
 assert.equal(await p.locator('.fpDeck [data-dock]').first().getAttribute('data-dock'),'4');
 await tap(p,'fpTab2');await touch(p,'[data-world="3"]');assert.equal(await p.locator('#fpEnter').isDisabled(),true);
 await touch(p,'[data-world="1"]');await tap(p,'fpEnter');assert.equal(await p.locator('#skyPort').isVisible(),false);
 assert.equal(await p.locator('#campaignSelect [data-num]').count(),10);
 await touch(p,'[data-num="18"]');await tap(p,'s21pick');
 await tap(p,'s21allyMode');await p.waitForFunction(()=>flightLab.state()[0]==='play');assert.deepEqual((await current(p)).slice(0,2),['play',18]);assert.ok((await current(p))[4]);await close()
}
async function complete(b){
 const {p,close}=await load(b,'androidApp',file,{html,init:()=>{
  const cleared={};for(let i=1;i<=100;i++)cleared[i]={score:15432,bestTime:118};
  localStorage.setItem('sky-vanguard.campaign.v1',JSON.stringify({selected:100,unlocked:100,cleared}))
 }});
 const before=await saved(p);
 await tap(p,'fleetChart');await waitArt(p,'orbs');assert.equal(await p.locator('[data-mode=free]').count(),10);
 await tap(p,'fpTab1');assert.match(await txt(p,'#fpBody h2'),/天空之城/);assert.equal(await p.locator('[data-prize][data-locked=false]').count(),10);
 await tap(p,'fpTab0');assert.match(await txt(p,'#fpStat'),/14 \/ 14/);
 const profiles=new Set();
 for(let i=13;i>=0;i--){
  if(i===6)await tap(p,'fpPrev');await touch(p,'[data-wing="'+i+'"]');
  const displayed=await checkDisplay(p,i);profiles.add(displayed.profile);
  assert.equal(await p.locator('#fpPin').count(),1);await inFrame(p,'#skyPort button')
 }
 assert.equal(profiles.size,14);
 await tap(p,'fpBack');
 for(const [w,h] of [[568,320],[667,375],[926,428],[960,360],[1024,768],[1366,768]]){
  await p.setViewportSize({width:w,height:h});await checkFrame(p,w,h);
  await inFrame(p,'#fleetNav button,#s21modeSelect button,#s21route');
  await tap(p,'fleetHangar');await checkDisplay(p,13);await inFrame(p,'#skyPort button');
  await tap(p,'fpTab1');await inFrame(p,'#skyPort button');
  await tap(p,'fpTab2');await inFrame(p,'#skyPort button');
  await tap(p,'fpBack')
 }
 assert.deepEqual(await saved(p),before);await close()
}
async function recover(b){
 const {p,close}=await load(b,'appleApp',file,{html,init:()=>{
  localStorage.setItem('sky-vanguard.campaign.v1',JSON.stringify({selected:19,unlocked:19,cleared:{10:{score:10}}}))
 }});
 let failed=0;
 await p.route(/flying0201\.webp/,route=>++failed<=2?route.abort():route.fallback());
 await tap(p,'fleetHangar');await p.locator('#fpRetry').waitFor({state:'visible'});
 await waitArt(p,'portraits');
 const fallback=p.locator('.fpPreview');
 assert.ok(await fallback.isVisible());assert.equal(await p.locator('.fpModel').isVisible(),false);
 assert.match(await fallback.evaluate(el=>getComputedStyle(el).backgroundImage),/portraits201\.webp/);
 assert.equal(await fallback.evaluate(el=>getComputedStyle(el).backgroundPosition),await p.locator('[data-wing="2"] .fpJet').evaluate(el=>getComputedStyle(el).backgroundPosition));
 await tap(p,'fpRetry');await checkDisplay(p,2);assert.ok(failed>=3);assert.ok(await p.locator('#fpRetry').isHidden());
 assert.match(await txt(p,'#fpStat'),/2 \/ 14/);await tap(p,'fpBack');
 await tap(p,'s21soloMode');await p.waitForFunction(()=>flightLab.state()[0]==='play');await p.evaluate(()=>flightLab.win());
 assert.match(await p.locator('#s21rSave').textContent(),/赤隼改装机/);
 await p.evaluate(()=>flightLab.lobby());await tap(p,'fleetHangar');
 assert.match(await txt(p,'#fpStat'),/3 \/ 14/);assert.match(await txt(p,'#fpBody h2'),/赤隼改装机/);
 await close()
}
async function linked(b){
 const {p,close}=await load(b,'appleApp',file,{html,init:()=>{
  localStorage.setItem('sky-vanguard.campaign.v1.online',JSON.stringify({wins:{10:true,19:true,20:true},selected:21}))
 }});
 await tap(p,'fleetHangar');assert.match(await txt(p,'#fpStat'),/4 \/ 14/);
 await tap(p,'fpTab2');await touch(p,'[data-world="2"]');assert.match(await txt(p,'#fpEnter'),/真人组队/);
 await tap(p,'fpEnter');await p.locator('#s21linkPanel').waitFor({state:'visible'});
 assert.equal(await p.locator('#s21duoStage').inputValue(),'21');
 assert.equal((await current(p))[1],1);await close()
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--disable-accelerated-2d-canvas','--disable-background-networking']});
 try{for(const test of [first,mixed,complete,recover,linked]){
   if(process.argv[3]&&process.argv[3]!==test.name)continue;
   await test(b);console.log('PASS',file,test.name)
 }}finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
