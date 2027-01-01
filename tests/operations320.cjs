// Offline functional and touch checks. Synthetic finishes exercise the UI and
// actual save/settlement paths. The separate baseline replays combat inputs.
const {load,file,tap}=require('./android189.cjs'),{chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(file,'utf8').replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();').replace('function loop(t){',()=>`
window.opsLab={
 plans(){return Array.from({length:100},(_,i)=>[squadBrief(i+1,true),squadBrief(i+1,false)])},
 info(){return [state,level,progress.selected,progress.unlocked,coopMode,fleetUI.tag()]},
 unlock(n){for(let j=1;j<=n;j++)progress.cleared[j]={score:500,bestTime:66};level=progress.selected=progress.unlocked=n;saveProgress();campaignMenu()},
 start(n,ai=false){level=n;startMode(ai)},
 finish(w=true,good=true){if(state!=='play')throw Error('not flying: '+state);
  p.hp=good?4:1;for(const t of targets())t.hp=good?5:1;bestStreak=good?17:0;
  if(w){kills=N;score=20321;traceEvent('kill',{kills,p:[480,195]})}
  finish(w,w?'演练':'战机损毁');closeSalute();resultReadyAt=0},
 repeat(){fleetUI.ops.settle(true,false)},menu(){campaignMenu()},
 retry(){start(true)},leave(){exitBattle()},advance(n=1){window.stamp+=n*86400000;window.dispatchEvent(new Event('pageshow'))},
 link(n){level=n;link={role:'guest',stage:n,round:1,started:true,connected:true,peerWing:0};coopMode=true;state='play';reset();fleetUI.ops.begin();showLinkResult('win','协同胜利');link=null;coopMode=false;campaignMenu()}
};
function loop(t){`);
const key='sky-vanguard.operations.v1';
const init=()=>{window.stamp=Date.UTC(2027,0,1,15,59,30);Date.now=()=>window.stamp};
const shot=async(p,name)=>{if(process.env.SKY_SHOTS)await p.screenshot({path:process.env.SKY_SHOTS+'/'+name+'.jpg',quality:90})};
async function hittable(p,selector){
 const bad=await p.evaluate(selector=>[...document.querySelectorAll(selector)].filter(b=>{
  if(b.disabled)return false;
  const r=b.getBoundingClientRect();
  return !r.width||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
 }).map(b=>b.id||b.innerText),selector);
 assert.deepEqual(bad,[],selector+' blocked '+bad)
}
async function layout(b,mode){
 const {p,close}=await load(b,mode,file,{html,init});p.on('pageerror',e=>console.error(e.message));
 for(const [width,height] of mode==='appleApp'?[[844,390],[390,844],[1024,768]]:[[568,320],[780,360],[915,412]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(260);
  await hittable(p,'#nextWing,#opDaily,#fleetNav button,#s21soloMode,#s21allyMode,#s21linkMode');
  const margins=await p.evaluate(()=>{
   const d=document.documentElement,save=d.style.getPropertyValue('--sky-clear');
   const cells=['nextWing','opDaily','fleetNav'].map(id=>document.getElementById(id));
   const result=[7,9.5,11.5,14].map(side=>{
    d.style.setProperty('--sky-clear',Math.max(innerWidth,innerHeight)*side/100+'px');
    const [a,b,c]=cells;
    return [b.offsetLeft-b.offsetWidth*.5-(a.offsetParent.offsetLeft+a.offsetLeft+a.offsetWidth),c.offsetLeft-b.offsetLeft-b.offsetWidth*.5,b.offsetWidth/Math.max(innerWidth,innerHeight)]
   });
   d.style.setProperty('--sky-clear',save);return result
  });
  assert(margins.every(([l,r,w])=>l>=1&&r>=1&&w>.12),JSON.stringify(margins));
  await tap(p,'opDaily');
  await p.waitForTimeout(480);
  const rows=await p.evaluate(()=>['.opOrb','.opWorld','.opSky h2','.opSky p','.opWeek','.opSky>small'].map(sel=>document.querySelector(sel).offsetTop));
  assert(rows.every((v,i)=>!i||v>rows[i-1]),JSON.stringify(rows));
  for(const i of [0,1,2]){
   await p.locator('[data-op-tab="'+i+'"]').tap();
   await hittable(p,'#skyOps button');
   if(i===1){
    await tap(p,'opRules');await p.locator('.opLadder').waitFor();
    assert.equal(await p.locator('.opLadder span').count(),5);await shot(p,width+'rules');
    await tap(p,'opNext');await p.locator('[data-op-jet="13"]').tap();
    assert(await p.locator('#opEquip').isDisabled());await hittable(p,'#skyOps button')
   }
   await shot(p,width+'tab'+i)
  }
  await tap(p,'opBack');await tap(p,'fleetHangar');await tap(p,'fpCareer');await tap(p,'opBack');
  await hittable(p,'#fpBack,#fpCareer');await tap(p,'fpBack');console.log('PASS touch',mode,width,height)
 }
 await close()
}
async function records(b){
 const {p,close}=await load(b,'appleApp',file,{html,init});p.on('pageerror',e=>console.error(e.stack));
 await p.setViewportSize({width:844,height:390});
 const db=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const day=v=>Object.values(v.days).at(-1);
 const lab=(method,...args)=>p.evaluate(([k,a])=>opsLab[k](...a),[method,args]);
 const hit=id=>tap(p,id);
 const select=(k,n)=>p.locator('[data-op-'+k+'="'+n+'"]').tap();
 for(const [guest,host] of await lab('plans')){
  const parse=s=>s.replace('建议分工　你','').split('，队友');
  assert.deepEqual(parse(guest),parse(host).reverse());assert(!guest.includes('undefined'))
 }
 assert.deepEqual(day(await db()).stages,[1,1,1]);
 await hit('opDaily');await hit('opSolo');await lab('finish',false);await lab('repeat');
 let v=await db();assert.equal(v.stars,0);assert.equal(v.flights[0].runs,1);assert.equal(v.flights[0].xp,0);
 await lab('retry');await lab('finish',true,false);await lab('repeat');
 v=await db();assert.equal(v.stars,1);assert.equal(v.flights[0].xp,40);assert.equal(v.flights[0].runs,2);
 await hit('s21start');await hit('opAI');await lab('advance');await lab('finish');await lab('repeat');
 v=await db();assert.equal(v.stars,3);assert.equal(v.sweeps,1);assert.equal(v.flights[0].xp,85);assert.equal(v.flights[0].last[0].mode,1);
 await hit('s21start');assert.equal(day(await db()).mask,0);
 assert.equal((await lab('info'))[1],2);await select('tab',2);await hit('opPin');assert.equal((await db()).pin,0);
 await hit('opBack');await p.reload();await p.waitForSelector('#opDaily .opSeal');
 await lab('start',1);await lab('finish');v=await db();
 assert.equal(v.sweeps,1);assert.equal(v.stars,3);assert.equal(v.flights[0].xp,110);
 console.log('PASS failure, retry, partial, AI, crossing midnight, duplicate settlement, equipped medal after reload');
 await lab('unlock',100);await lab('advance',2);
 v=await db();const stages=day(v).stages;
 assert.equal(new Set(stages).size,3);assert.equal(stages[2]%5,0);
 await hit('opDaily');await select('tab',2);
 for(const j of [2,3])assert.equal(await p.locator('[data-op-medal="'+j+'"]').getAttribute('data-locked'),'false');
 await select('tab',0);await hit('opSolo');assert.equal((await lab('info'))[1],stages[0]);
 await lab('finish');await hit('s21start');assert.deepEqual((await lab('info')).slice(1,4),[100,100,100]);
 await hit('opAI');await lab('leave');assert.deepEqual((await lab('info')).slice(1,5),[100,100,100,false]);
 await hit('opDaily');await select('tab',1);await select('jet',1);await hit('opEquip');await hit('opBack');
 const prior=(await db()).flights[0].xp;
 await lab('start',stages[1]);await lab('finish');await lab('menu');
 await lab('start',stages[2]);await lab('finish');await lab('menu');
 v=await db();assert.equal(day(v).mask,7);assert.equal(v.sweeps,2);assert.equal(v.flights[1].wins,2);assert.equal(v.flights[0].xp,prior);
 await lab('link',10);v=await db();assert.equal(v.flights[1].links,1);assert.equal(v.flights[1].last[0].mode,2);
 console.log('PASS real progression cursor through replay and exit, legacy collection, new aircraft, automatic credit, linked stats');
 await p.evaluate(()=>{
  for(let j=1;j<=22;j++){opsLab.start(j);opsLab.finish();opsLab.menu()}
 });
 v=await db();assert(v.flights[1].xp>=600);assert.equal(v.flights[1].last.length,4);
 await hit('opDaily');await select('tab',1);assert.match(await p.locator('#opRules').innerText(),/传奇/);
 await select('tab',2);await select('medal',5);await hit('opPin');assert.equal((await db()).pin,5);await hit('opBack');
 await p.evaluate(()=>{for(let i=1;i<=45;i++)opsLab.advance()});
 v=await db();assert(Object.keys(v.days).length<=35);assert.equal(v.sweeps,2);assert.equal(v.flights[1].wins,25);
 await p.evaluate(key=>localStorage.setItem(key,'{"flights":[null],"days":{"22222":{"stages":[0,0,150]}},"pin":999}'),key);
 await p.reload();await hit('opDaily');await select('tab',1);await hittable(p,'#skyOps button');
 assert.equal((await db()).flights.length,14);
 console.log('PASS mastery, pin, bounded history, corrupt storage');
 await close()
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-accelerated-2d-canvas','--disable-background-networking']});
 try{await records(b);for(const m of ['appleApp','androidApp'])await layout(b,m)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
