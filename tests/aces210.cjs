// Offline only. Launch with node tests/aces210.cjs campaign.html or mobile-offline/index.html
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {load,tap,file,checkFrame}=require('./android189.cjs');
const source=fs.readFileSync(file,'utf8');
const html=source.replace('function loop(t){','window.aceLab={get:()=>[state,level,time,score,p.hp,p.tier],song:()=>sceneCue()};function loop(t){')
 .replace('const a=g.a,renderer=drawSortie(field,g,tone,look);','const a=g.a,renderer=drawSortie(field,g,tone,look);window.aceLab.g=g;')
 .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();')
 .replace('if((effects[kind]||0)>g.age)return;', 'if(window.fastCombat|| (effects[kind]||0)>g.age)return;');
const key='sky-vanguard.aces.v1';
const save=p=>p.evaluate(()=>['sky-vanguard.campaign.v1','sky-vanguard.campaign.v1.online','sky-vanguard.playtest.v1'].map(k=>localStorage.getItem(k)).concat(window.aceLab.get()));
const rec=(p,i)=>p.evaluate(([key,i])=>JSON.parse(localStorage.getItem(key)||'{}')[i],[key,i]);
function all(){
 const k='sky-vanguard.campaign.v1';
 if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({selected:11,unlocked:100,cleared:Object.fromEntries(Array.from({length:100},(_,i)=>[i+1,{score:i+9}]))}));
 if(!localStorage.getItem('sky-vanguard.fleet.v1'))localStorage.setItem('sky-vanguard.fleet.v1',JSON.stringify({pin:4,seen:16383}))
}
const query=(p,css)=>p.locator(css).tap(),hangar=async p=>{await tap(p,'fleetHangar');await p.waitForSelector('#fpBody.fpReady .fpModel')};
const ready=p=>p.waitForFunction(()=>document.querySelector('#skyPort.fpPortraits #fpBody.fpReady .fpModel'));
async function fits(p,sel){
 const bad=await p.evaluate(css=>[...document.querySelectorAll(css)].filter(e=>{
   if(!e.offsetWidth)return false;
   const r=e.getBoundingClientRect();
   return r.top<-.6||r.left<-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6||e.scrollWidth>e.clientWidth+2||
    (!e.disabled&&!e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))
  }).map(e=>[e.id,e.innerText,e.clientWidth,e.scrollWidth]),sel);
 assert.deepEqual(bad,[],'buttons outside bounds or covered '+JSON.stringify(bad))
}
async function book(b){
 const {p,close}=await load(b,'appleApp',file,{html,init:()=>{localStorage.setItem('sky-vanguard.aces.v1','invalid');localStorage.setItem('sky-vanguard.campaign.v1.online',JSON.stringify({wins:{19:true}}))}});
 const before=await save(p);await hangar(p);await ready(p);
 assert.match(await p.locator('.fpFile h2').innerText(),/赤隼改装机/);
 await query(p,'[data-wing="5"]');assert.equal(await p.locator('#fpAce,[data-paint]').count(),0);
 await query(p,'[data-wing="4"]');await query(p,'[data-paint="2"]');assert.match(await p.locator('.fpSkill').innerText(),/预览/);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'invalid');
 await tap(p,'fpAce');await ready(p);assert.equal(await p.locator('.fpModel canvas').count(),0);
 await tap(p,'aceLaunch');await p.waitForFunction(()=>aceLab.g.age>.1);
 const pt=await p.locator('#aceField').boundingBox(),x=pt.x+.46*pt.width,y=pt.y+.33*pt.height;
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-.2*pt.width,y+.1*pt.height,{steps:5});
 await p.mouse.up();await p.waitForFunction(()=>aceLab.g.a.x>268&&aceLab.g.a.y>293);
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-pt.width*.43,y);await p.mouse.up();
 assert.equal(await p.evaluate(()=>aceLab.g.a.targetY),392);
 await tap(p,'acePulse');assert.ok(await p.evaluate(()=>aceLab.g.a.burst>0&&aceLab.song()==='flight'));
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await p.waitForSelector('#aceContinue');await fits(p,'#skyPort button');
 assert.equal(await p.locator('#acePulse').isVisible(),false);
 const frozen=await p.evaluate(()=>aceLab.g.age);await p.waitForTimeout(120);assert.equal(await p.evaluate(()=>aceLab.g.age),frozen);
 await tap(p,'aceContinue');await p.waitForFunction(v=>aceLab.g.age>v,frozen);
 await p.keyboard.press('Escape');await tap(p,'aceRetreat');assert.equal(await p.evaluate(()=>aceLab.song()),'hangar');
 assert.deepEqual(await save(p),before);await close()
}
// Normal pilot inputs only. Advancing fixed ticks without rendering makes the complete mission deterministic.
async function pilot(p,mode){
 const out=await p.evaluate(mode=>{
  window.fastCombat=true;
  const g=aceLab.g,a=g.a,h=[],stages=new Set(),counts=new Set();let echoes=0;
  for(let t=0;t<7200&&!g.ended;t++){
   if(mode&&t%16===0){
    const target=g.leader||g.foes.filter(e=>e.x>a.x&&e.x<1015).sort((e,h)=>e.x-h.x)[0];
    let y=target?.y??220;
    if(mode===2&&g.items.length&&g.items[0].x<a.x+270)y=g.items[0].y;
    if(mode!==2)y+=68*Math.sin(g.age*2+2);
    a.targetX=190+32*Math.cos(g.age+2);a.targetY=Math.max(48,Math.min(392,y));
    if(g.age>3.7&&a.cd<=0)g.pulse()
   }
   stages.add(g.act);const n=g.shotsOut;g.step();
   if(g.shotsOut>n)counts.add(g.shots.filter(x=>x.src==='pilot'&&x.life<=1/60).length);
   if(g.ghost&&t>=600){
    const old=h[t-600];
    if(Math.abs(g.ghost.y-old[1])>.001||Math.abs(g.ghost.x-old[0])>.001||g.ghost.fired!==old[2])throw Error('flight recorder drift');
    echoes++
   }
   h.push([a.x,a.y,g.shotsOut>n])
  }
  window.fastCombat=false;
  return [g.ended,g.age,Array.from(stages),Array.from(counts),echoes,g.kills,g.best]
 },mode);
 await p.waitForSelector('#aceHome');await p.waitForTimeout(680);await fits(p,'#skyPort button');return out
}
async function prizes(b){
 const {p,close}=await load(b,'appleApp',file,{html,init:all});
 const before=await save(p);
 await hangar(p);await tap(p,'fpAce');await tap(p,'aceLaunch');
 let r=await pilot(p,0);assert.equal(r[0],-1);assert.equal((await rec(p,4)).won,false);
 await tap(p,'aceAgain');r=await pilot(p,1);
 assert.equal(r[0],1);assert.deepEqual(r[2],[0,1,2]);assert([7,9,11].every(n=>r[3].includes(n)));assert(r[4]>1100);assert(r[6]>=30);
 await tap(p,'aceWear');await ready(p);assert.equal((await rec(p,4)).coat,2);assert.equal((await rec(p,4)).master,true);
 await p.waitForSelector('.fpModel [data-skin^="4-2-"]');
 await tap(p,'fpTab1');await p.waitForSelector('[data-dock="4"] canvas');await tap(p,'fpBack');
 assert.deepEqual(await save(p),before);
 await p.reload();await hangar(p);await p.waitForSelector('.fpModel [data-skin^="4-2-"]');
 await query(p,'[data-paint="1"]');assert.equal((await rec(p,4)).coat,1);
 await query(p,'[data-wing="0"]');await tap(p,'fpAce');await tap(p,'aceLaunch');
 const ordinary=await pilot(p,1);assert.equal(ordinary[0],1);assert(ordinary[6]<7,'expected non-master rescue');
 assert.equal((await rec(p,0)).won,true);assert.equal((await rec(p,0)).master,false);
 await tap(p,'aceWear');assert.equal((await rec(p,0)).coat,1);
 await query(p,'[data-paint="2"]');assert.equal((await rec(p,0)).coat,1);
 await tap(p,'fpBack');assert.deepEqual(await save(p),before);
 await tap(p,'s21soloMode');await p.waitForFunction(()=>aceLab.get()[0]==='play');
 assert.equal(await p.evaluate(()=>aceLab.get()[1]),11);assert.equal(await p.locator('#aceField').count(),0);
 console.log('pilot',JSON.stringify(r),'normal',JSON.stringify(ordinary));await close()
}
async function gallery(b){
 const {p,close}=await load(b,'androidApp',file,{html,init:all});
 await p.setViewportSize({width:852,height:393});await checkFrame(p,852,393);
 const before=await save(p);await hangar(p);
 const titles=new Set();
 for(let i=0;i<14;i++){
  if(i===7)await tap(p,'fpNext');
  await query(p,'[data-wing="'+i+'"]');await ready(p);
  const colors=new Set();
  for(let k of [1,2,0]){
   await query(p,'[data-paint="'+k+'"]');await fits(p,'#skyPort button');
   const stamp=await p.evaluate(()=>{
    const cv=document.querySelector('.fpModel canvas');if(!cv)return 'base';
    const bytes=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
    let sum=0,n=0;
    for(let t=0;t<bytes.length;t+=12)if(bytes[t+3]>190){sum+=bytes[t]+bytes[t+1]*2+bytes[t+2]*3;n++}
    if(n<3000)throw Error('transparent livery');
    return [n,sum]
   });
   colors.add(JSON.stringify(stamp))
  }
  assert.equal(colors.size,3);
  await tap(p,'fpAce');await ready(p);titles.add(await p.locator('.acePlaque h2').innerText());await fits(p,'#skyPort button');
  await tap(p,'aceLaunch');await p.waitForFunction(()=>aceLab.g.age>.12);
  assert.equal(await p.evaluate(()=>aceLab.g.i),i);
  await tap(p,'acePause');await tap(p,'aceRetreat')
 }
 assert.equal(titles.size,14);await tap(p,'fpTab1');
 for(let j=0;j<5;j++){
  await query(p,'[data-step="'+j+'"]');await p.waitForSelector('.fpReady .fpHull canvas');
  const frame=()=>p.locator('.fpHull canvas').evaluate(c=>c.toDataURL().slice(-10000));
  const pic=await frame();await p.waitForTimeout(210);assert.notEqual(pic,await frame());await fits(p,'#skyPort button')
 }
 await tap(p,'fpBack');assert.deepEqual(await save(p),before);await close()
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--disable-background-networking','--disable-accelerated-2d-canvas']});
 try{for(const test of [book,prizes,gallery]){
  if(process.argv[3]&&process.argv[3]!==test.name)continue;
  await test(b);console.log('PASS',file,test.name)
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
