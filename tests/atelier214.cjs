// CHROMIUM_PATH=... [SKY_SHOTS=out] node tests/atelier214.cjs [campaign.html|mobile-offline/index.html]
// Stepped visual states, with the actual level templates and native 2D canvas.
// All hooks run in the in-memory fixture. No cheat or test mode in the release.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{file,load,shot}=require('./android189.cjs');
function hooks(){
 sound=musicOn=cloudEnabled=false;
 const orig=CanvasRenderingContext2D.prototype.drawImage;
 const stamps=new Set();
 CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
  const result=orig.call(this,img,...args);
  if(img.src?.endsWith('/jade214.webp'))stamps.add(args.slice(0,4).join());
  return result
 };
 function start(n){
  clearDebrief();state='play';level=n;link=null;coopMode=true;reset();clearTouch();
  $('overlay').style.display='none';modeUI();time=1.2;spawnCD=999
 }
 function render(){
  const geometry=()=>JSON.stringify([time,base,p,ally,kills,spawned,walls,turrets,foes,jade.run,shots,loot,powerItems]);
  const saved=geometry();stamps.clear();hud();draw();
  if(saved!==geometry())throw Error('A draw changed combat state in level '+level);
  return [...stamps]
 }
 window.stage=n=>{start(n);return render()};
 window.warmed=()=>jadeArt.ready&&worldArt.active&&bplus.masonry;
 window.redraw=()=>render();
 window.showState=([n,name])=>{
  start(n);
  const s=jade.run,a=s.ship;
  function contact(count,x=468,y=121){
   kills=spawned=count;jade.beginWave(Math.floor(count/5));spawn(x);
   const e=foes.at(-1);e.x=x;e.y=y;e.dir=Math.PI/2;return e
  }
  switch(name){
   case 'echo':
    Object.assign(s.gate,{mode:'play',ghost:{x:442,y:199,dir:-1.2},path:[[0,325,311],[1,442,199]],until:10});break;
   case 'laser':case 'bomb':case 'mirror':case 'cloak':
    contact(['laser','mirror'].includes(name)?0:5);
    s.weapon={kind:name,end:time+7};break;
   case 'rival':contact(n===13?2:6);break;
   case 'swarm':s.swarm.push({x:444,y:200,dir:1,vx:50,vy:80,leave:5});break;
   case 'broken':
    s.nodes[0].hp=1;s.nodes.at(-1).hp=0;s.hot.push({x:663,y:181,start:1,end:6});break;
   case 'lock':
    a.next=0;a.hits=1;base.x=349;a.course=-1;time=6;jade.tick(.03);break;
   case 'repair':
    a.parts.forEach(m=>m.hp=0);a.repairing=a.parts[0];a.parts[0].repair=.67;
    p.x=base.x-100;p.y=base.y-26;break;
   case 'online':
    a.parts.forEach(m=>m.hp=3);a.turnAt=time;a.boostUntil=time+1;p.x=712;p.y=237;break;
   case 'boss':case 'wings':{
    const e=contact(N-1);
    if(name==='wings'){e.seal=0;e.hp=e.edge;jade.advanceDuel(e)}
    break
   }
   case 'pickups':
    turrets.push({x:503,y:192,dir:-.5,life:15});loot.push({x:391,y:149,value:1});
    powerItems.push({x:328,y:214,type:'heal',end:8});break
  }
  return render()
 }
}
const src=fs.readFileSync(file,'utf8'),atlas=JSON.parse(src.match(/const frames=(\{"isle".*\});/)[1]);
const names=new Map(Object.entries(atlas).map(([k,v])=>[v.join(),k]));
const html=src.replace('function loop(t){',()=>';('+hooks.toString()+')();function loop(t){if(state!=="ready")return;')
 .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();')
 .replace(/<script src="sky-rank\.js[^>]+><\/script>/,'');
const cases=[
 [11,'open','portal'],[11,'echo','echo'],[12,'laser','laser'],[12,'bomb','bomb'],
 [13,'rival','post rival'],[14,'open','battery isle amber relay pipe'],[14,'broken','split leak'],
 [15,'boss','ace seal'],[15,'wings','wing'],[16,'open','deck turn drive gun screen care'],
 [17,'cloak','cloak'],[17,'mirror','mirror'],[17,'pickups','friend'],
 [18,'open','driveOff gunOff'],[18,'lock','lock evade'],[18,'repair','screenOff careOff'],[18,'online','drive gun'],
 [19,'rival','rivalX nova'],[19,'swarm','escort'],[20,'open','portal deck'],[20,'boss','seal'],[20,'wings','wing']
];
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-accelerated-2d-canvas']});
 try{
  const {p,close}=await load(b,file.includes('mobile-offline')?'portrait':'appleApp',file,{html,init:()=>{}});
  await p.waitForFunction(()=>!!window.stage);
  if(!file.includes('mobile-offline'))await p.setViewportSize({width:854,height:393});
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('jade214.webp'))),false);
  let count=0;
  await p.route('**/jade214.webp',route=>++count===1?route.abort():route.fallback());
  const error=p.waitForEvent('requestfailed',r=>r.url().endsWith('jade214.webp'));
  assert.deepEqual(await p.evaluate(()=>stage(18)),[]);
  await error;await p.waitForTimeout(150);
  assert.deepEqual(await p.evaluate(()=>redraw()),[]);
  await p.evaluate(()=>{window.dispatchEvent(new Event('pageshow'));redraw()});
  await p.waitForFunction(()=>warmed());
  assert.equal(count,2);
  console.log('PASS',file,'lazy load, blocked sheet, playable fallback and resume retry');
  const seen=new Set();
  for(const [n,test,expected] of cases){
   const used=(await p.evaluate(args=>showState(args),[n,test])).map(k=>names.get(k));
   for(const name of used)seen.add(name);
   for(const name of expected.split(' '))assert(used.includes(name),[n,test,name,used].join(' / '));
   await shot(p,'jade-'+n+'-'+test)
  }
  assert.deepEqual([...seen].sort(),Object.keys(atlas).sort());
  for(const n of [10,21])assert.deepEqual(await p.evaluate(n=>stage(n),n),[]);
  assert.equal(count,2);
  console.log('PASS',file,cases.length,'scenes,',seen.size,'unique sprites, unchanged geometry, chapter boundaries');
  await close()
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
