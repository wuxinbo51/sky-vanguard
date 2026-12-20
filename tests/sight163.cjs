// Node + @napi-rs/canvas. Run from repository root with campaign.html or mobile-offline/index.html.
const checks=String.raw`
sound=musicOn=false;
function start(n){level=n;state='play';coopMode=true;link=mock('host');Object.assign(link,{started:true,connected:true,round:1});reset()}
let buried=0,relocated=0,checks=0;
for(let n=1;n<=100;n++){
 start(n);
 const objectives=[...missionObjects,...(n===1?prisms:n===2?arches:n===3?skyKeys:[])];
 for(const width of [353,375,393,402,440]){
  const sw=({353:768,375:812,393:852,402:874,440:956})[width],sh=width*.9235,u=sh/350,k=432/(sh-width*.05);
  for(const margin of [0,.095,.115]){
   const shift=Math.max(sw*.06-18*u,sw*margin-9*u);
   const pads=[[102,99,100],[191,60,62],[108,191,60],[39,186,58],[-37,211,50],[-37,272,50]].map(([x,y,z])=>({x:468+Math.sign(x)*(sw/2-shift-Math.abs(x)*u)*k,y:(sh-y*u)*k,r:z*u*k/2}));
   const joy=Math.min(124,sh*.34,sw*.17);
   pads.push({x:468+(Math.max(sw*.136,Math.max(sw*.06,sw*margin)+joy/2)-sw/2)*k,y:sh*.71*k,r:joy*k/2});
   for(const v of [p,ally,...objectives])assert(pads.every(o=>d(v,o)>o.r+(v.r||16)),JSON.stringify([n,width,margin,v.x,v.y,pads.find(o=>d(v,o)<o.r+17)]));
   checks++
  }
 }
 assert(ally.x>W/2&&ally.hp>0&&p.x<W/2);
 if(n<=10){for(const side of [false,true]){placeReward(1,side);assert(city.drop&&!thumbZone(city.drop,19))}}
 if(canPowerDrop(n,0,0,10,0,0))for(const w of walls.slice()){
  const q={x:w.x+18,y:w.y+18};
  if(w.k!=='b'||!thumbZone(q,17))continue;
  const at=walls.indexOf(w);walls.splice(at,1);
  const spot=clearSite(q,17,95,missionObjects);buried++;
  if(spot!==q){assert(!thumbZone(spot,17)&&navLine({r:12},q,spot));relocated++}
  walls.splice(at,0,w)
 }
 const before=JSON.stringify(missionObjects.map(o=>[o.x,o.y])),packet=JSON.parse(JSON.stringify(linkSnapshot()));
 const x=ally.x;link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&p.x===x&&before===JSON.stringify(missionObjects.map(o=>[o.x,o.y])),String(n))
}
console.log({checks,buried,relocated})
start(7);walls=[];powerItems=[{x:790,y:320,life:10,type:'rapid'}];Object.assign(ally,{x:741,y:320});
walls=[{x:748,y:300,k:'m'}];updatePowerItems(.01);assert.equal(powerItems.length,1);
walls=[];updatePowerItems(.01);assert(!powerItems.length&&ally.rapid===5);
powerItems=[{x:790,y:320,life:10,type:'rapid'}];foes=[{x:788,y:320,r:12,hp:1}];updatePowerItems(.01);assert.equal(foes[0].rapid,5);
powerItems=[{x:390,y:320,life:10,type:'rapid'}];Object.assign(p,{x:341,y:320});updatePowerItems(.01);assert.equal(powerItems.length,1);
const pad={x:790,y:320,r:82,el:document.getElementById('s21fire')};
function check(t,a){updatePadSight([pad],t);assert.equal(pad.alpha,a,t+' opacity '+pad.alpha)}
ally.x=570;check(0,.2);foes=[];check(99,.2);check(151,1);
powerItems[0].x=790;check(160,.15);ally.x=790;check(170,.13);
drawPadHints([pad]);shots=[{team:'enemy',x:690,y:320,vx:500,vy:0}];check(180,.1);shots=[];check(340,.13);
const custom={r:82,y:315,x:520,el:document.getElementById('other')};updatePadSight([custom],341);assert.equal(custom.alpha,1);assert.equal(pad.alpha,.13);
document.getElementById('battleStage').skyPads=[pad];draw();state='pause';check(342,1);
console.log('guest sync, contest, visibility, forecast and recovery OK')
start(3);walls=[];spawnCD=99;Object.assign(p,{x:670,y:330});ally.x=490;
loot=[{x:780,y:330,value:1,life:12}];step(.016);assert(loot[0].x<780)
Object.assign(ally,{hp:0,respawn:0});tickOnlineRespawn(ally,p,1,.1);assert(ally.hp>0&&!thumbZone(ally,21))
start(3);link=null;coopMode=false;reset();walls=[];spawnCD=99;Object.assign(p,{x:300,y:330});
loot=[{x:410,y:330,value:1,life:12}];step(.016);assert.equal(loot[0].x,410)
console.log('magnet, standard range and respawn OK')
`
const fs=require('fs'),vm=require('vm'),{createCanvas}=require('@napi-rs/canvas'),canvas=createCanvas(1404,648);canvas.getContext('2d').scale(1.5,1.5)
let noop=()=>{},els={},el=id=>els[id]??=new Proxy({style:{setProperty:noop,removeProperty:noop},dataset:{},getContext:()=>canvas.getContext('2d'),classList:{add:noop,toggle:noop,remove:noop},querySelector:el,querySelectorAll:()=>[],getBoundingClientRect:()=>({width:936,height:432,x:0,y:0}),hidden:true,value:'',innerHTML:''},{get:(a,k)=>a[k]??noop})
let ctx={console,URL,URLSearchParams,location:new URL('https://local.invalid/'),performance,navigator:{},localStorage:{getItem:()=>null,setItem:noop},document:{body:el('body'),createElement:el,querySelector:el,getElementById:el,addEventListener:noop,querySelectorAll:()=>[]},setTimeout:noop,setInterval:noop,addEventListener:noop,requestAnimationFrame:noop,clearTimeout:noop,clearInterval:noop,innerWidth:936,innerHeight:432,matchMedia:()=>({matches:false,addEventListener:noop})}
ctx.window=ctx
const file=process.argv[2]||'campaign.html',path=require('path')
const src=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0]
const {Image,loadImage}=require('@napi-rs/canvas')
ctx.Image=class extends Image{set src(s){super.src=fs.readFileSync(path.join(path.dirname(file),s))}}
Object.assign(ctx,{fs,canvas,assert:require('assert'),delay:()=>new Promise(r=>setTimeout(r,90)),clearInterval:noop,clearTimeout:noop})
ctx.document.createElement=(name)=>name==='canvas'?createCanvas(1,1):el(name)
ctx.matchMedia=()=>({matches:true,addEventListener:noop})
const session=src.match(/const session=({role,code,token:randomHex.*?});/)[1].replace("randomHex()","'test'")
vm.runInNewContext(src.slice(0,src.indexOf('reset();cloudInit()'))+'const mock=(role,code="TEST22")=>('+session+');'+checks+'})();',ctx)
