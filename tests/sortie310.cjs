// Offline Playwright, no online writes. Fixtures jump to the end of a round only where noted.
const {load,file,tap}=require('./android189.cjs'),{chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(file,'utf8').replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();').replace('function loop(t){',()=>`
window.check310={
 choose(n){level=n;campaignMenu()},
 read(){return [state,level,fleetUI.tag(),time]},
 encounter(){traceEvent('hit',{reflected:true,team:'player',hp:0,p:[480,195]})},
 end(w=true){if(w){kills=N;score=16234;traceEvent('kill',{kills,p:[480,195]})}finish(w,w?'演练':'战机损毁');closeSalute();resultReadyAt=0},
 looks(){return new Set(Array.from({length:42},(_,id)=>fleetUI.skin(id).cell.toDataURL())).size},
 inspect(){const labels=[];for(let n=1;n<=20;n++){fleetUI.missionCard(Math.floor((n-1)/10),n);labels.push(document.getElementById('mapBrief').innerText)}return labels},
 checkDefense(){
  base.hp=1;base.shield=0;
  fleetUI.clip.block({vx:0,vy:200},{team:'player'},base.x,base.y-20)
 },
 testGuest(){let session={compatible:true,role:'guest',started:true};
  return [23,-1,42,1.1,'12',null,0,41].map(wing=>{handleLinkControl(session,{type:'helloAck',version:TRACE_VERSION,wing});return session.peerWing})}
};
function loop(t){`);
async function inside(p,ids){
 const bad=await p.evaluate(ids=>ids.filter(id=>{
  const b=document.getElementById(id),r=b.getBoundingClientRect();
  return !r.width||r.x<-.7||r.y<-.7||r.right>innerWidth+.7||r.bottom>innerHeight+.7||
   !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
 }),ids);assert.deepEqual(bad,[])
}
const pause=async(p,ms)=>p.waitForTimeout(ms);
async function first(b,mode,width,height){
 const {p,close}=await load(b,mode,file,{html,init:()=>{if(!localStorage.getItem('sky-vanguard.fleet.v1'))localStorage.setItem('sky-vanguard.fleet.v1','{"sortie":13}')}});
 p.on('pageerror',e=>console.log(e.stack));
 await p.setViewportSize({width,height});await pause(p,520);
 const read=()=>p.evaluate(()=>check310.read().slice(0,3));
 assert.deepEqual(await read(),['ready',1,0]);
 await inside(p,['nextWing','s21soloMode','s21allyMode']);
 await tap(p,'nextWing');await pause(p,420);
 assert.match(await p.locator('#fpBody h2').innerText(),/金翼/);
 assert.equal(await p.locator('#fpUse').count(),0);
 await tap(p,'fpBack');await tap(p,'s21route');
 const labels=await p.evaluate(()=>check310.inspect());
 assert.equal(new Set(labels).size,20);assert(!labels.some(x=>!x||x.includes('undefined')));if(width===844)console.log(labels.slice(10).map(s=>s.split('\n')[1]));
 await tap(p,'s21homeBack');
 assert.deepEqual(await p.evaluate(()=>check310.testGuest()),[23,0,0,0,0,0,0,41]);
 await p.evaluate(()=>check310.choose(5));await tap(p,'s21soloMode');
 await p.waitForFunction(()=>check310.read()[3]>.82);
 await p.evaluate(()=>check310.encounter());await pause(p,210);
 await p.evaluate(()=>check310.end());await pause(p,1220);
 await inside(p,['showMoment','wearReward','s21start']);
 assert.match(await p.locator('#showMoment').innerText(),/借墙反杀/);
 await tap(p,'showMoment');await pause(p,230);
 await inside(p,['momentBack']);assert(await p.evaluate(()=>document.getElementById('momentScreen').querySelector('canvas').getContext('2d').getImageData(0,0,624,288).data.some(v=>v>100)));
 if(width===844){await p.locator('#momentAgain').waitFor({state:'visible'});await tap(p,'momentAgain')}
 await tap(p,'momentBack');assert.deepEqual(await read(),['win',5,0]);
 await tap(p,'wearReward');assert.deepEqual(await read(),['win',5,3]);
 await tap(p,'s21start');await pause(p,220);assert.deepEqual(await read(),['play',6,3]);
 await p.waitForFunction(()=>check310.read()[3]>.8);
 await p.evaluate(()=>{check310.checkDefense();check310.end(false)});await pause(p,1200);
 assert.match(await p.locator('#showMoment').innerText(),/极限护城/);
 await tap(p,'s21start');assert.deepEqual(await read(),['play',6,3]);await p.reload();
 await p.waitForFunction(()=>window.check310?.read()[0]==='ready');assert.equal((await read())[2],3);
 await close();console.log('PASS',mode,width,height,'locked preview, map, reward, clip, retry, persistence, peer data');
}
async function full(b){
 const {p,close}=await load(b,'androidApp',file,{html,init:()=>{
  const cleared={},a={};for(let i=1;i<=100;i++)cleared[i]={score:11111,bestTime:118};
  for(let i=0;i<14;i++)a[i]={won:true,master:true,coat:0};
  localStorage.setItem('sky-vanguard.campaign.v1',JSON.stringify({selected:100,unlocked:100,cleared}));
  if(!localStorage.getItem('sky-vanguard.aces.v1'))localStorage.setItem('sky-vanguard.aces.v1',JSON.stringify(a))
 }});
 await p.setViewportSize({width:667,height:320});await pause(p,400);
 assert.equal(await p.evaluate(()=>check310.looks()),42);
 const campaign=()=>p.evaluate(()=>localStorage.getItem('sky-vanguard.campaign.v1')),old=await campaign();
 const updates=[];
 await p.route('**/functions/v1/sky-rank',async r=>{
  const body=r.request().postDataJSON();if(body.action==='wing')updates.push(body.wing);
  await r.fulfill({json:{ok:true}})
 });
 await tap(p,'fleetHangar');await pause(p,470);await inside(p,['fpUse','fpPin','fpAce']);
 await tap(p,'fpPin');
 for(let i=13;i>=0;i--){
  if(i===6)await tap(p,'fpPrev');
  const ids=await p.evaluate(i=>{
   document.querySelector('[data-wing="'+i+'"]').click();document.getElementById('fpUse').click();
   return [0,1,2].map(k=>{document.querySelector('[data-paint="'+k+'"]').click();return check310.read()[2]})
  },i);assert.deepEqual(ids,[i*3,i*3+1,i*3+2]);
 }
 await pause(p,700);assert.equal(updates.at(-1),2);assert.equal(await campaign(),old);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sky-vanguard.fleet.v1')).pin),13);
 await p.reload();await pause(p,490);assert.equal(await p.evaluate(()=>check310.read()[2]),2);
 await close();console.log('PASS 14 x 3 distinct looks, paint, carrier independent, score unchanged, last selection sent, reload')
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-accelerated-2d-canvas']});
 try{
 await first(b,'appleApp',844,390);await first(b,'androidApp',568,320);
 await first(b,'appleApp',390,844);await full(b)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
