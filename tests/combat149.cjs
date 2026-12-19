// Run with Node and @napi-rs/canvas. Optional argument: mobile-offline/index.html.
const checks=String.raw`
{
sound=musicOn=false;
function fresh(n){
 level=n;link=null;coopMode=false;state='play';reset();clearTouch();spawnCD=999;walls=[];foes=[];p.x=130;p.y=145;p.dir=0;p.cd=0;
}
let cnt=[0,0,0,0];
for(let n=1;n<=100;n++){
 fresh(n);
 for(let i=0;i<N;i++){assert(spawn(60+i*42));}
 const marked=foes.filter(e=>e.sigil);
 assert(marked.length,n+' no mark');let mode=marked[0].sigil;cnt[mode]++;
 assert.equal(marked.length,mode===3?2:1,'level '+n);
 assert(!marked.some(e=>e.ace||e.support||e.special))
 drawTempo();
 for(const e of marked)kill(e,'player');
 if(mode===1)assert(foes.some(o=>o.frozen>0))
 if(mode===2)assert(p.rapid>0)
 if(mode===3)assert(base.shield>=3.5)
}
console.log('100 optional waves',cnt)
fresh(1);
const shot=(v)=>({x:v.x+10,y:v.y,team:'enemy',r:3,alt:0,vx:-210,vy:0,life:2});
shots=[shot(p)];dash();step(.016);assert(p.rapid>1.7&&p.dash<=1.6&&p.hp===4);draw();
let first=p.rapid;shots=[shot(p)];step(.016);assert(p.rapid<first);
fresh(1);shots=[shot(p)];step(.016);assert.equal(p.hp,3);assert(!p.rapid)
for(let i=0;i<5;i++)confirmHit(100,154,14,'hit');
assert.equal(runHits,5);draw();time+=1.5;confirmHit(120,134,14,'kill');assert.equal(runHits,1)
fresh(41);const box=missionObjects[0];box.pickupAt=0;time=4.49;finishTask(box);assert(p.rapid>=3&&base.shield>=3);
fresh(41);missionObjects[0].pickupAt=0;time=4.51;finishTask(missionObjects[0]);assert(!p.rapid)
fresh(42);Object.assign(p,{x:missionObjects[0].x,y:missionObjects[0].y});shots=[shot(p),shot(p)];advanceTasks(.016);advanceTasks(.016);assert.equal(shots.filter(b=>b.reflected).length,1)
fresh(43);finishTask(missionObjects[0]);assert.equal(relayUntil,5);time=4;finishTask(missionObjects[1]);assert(p.rapid>0);draw()
fresh(44);toggle();finishTask(missionObjects[0]);land();assert.equal(p.flightCD,0);toggle();land();assert(p.flightCD>0)
fresh(45);let core=missionObjects[0];const mob={x:core.x+100,y:core.y,hp:2};foes=[mob];shots=[shot(mob),{...shot(mob),heavy:true}];finishTask(core);assert(mob.frozen>0);assert(shots[0].life===0&&shots[1].life>0)
fresh(43);link=mock('host');link.started=true;link.round=1;link.connected=true;coopMode=true;reset();relayUntil=4;wingWindow=2;spawn();foes[0].sigil=1;foes[0].sigilEnd=7;const data=JSON.parse(JSON.stringify(linkSnapshot()));link=mock('guest');link.connected=true;applyLinkSnapshot(link,data);assert(link.started);assert.equal(foes[0].sigil,1);assert.equal(wingWindow,2);assert.equal(relayUntil,4);draw();
console.log('Dodge, damage, chain, delivery thresholds, capture reflection, relay, flight, pulse and online state OK')
}
{
sound=musicOn=false;level=1;link=null;coopMode=false;state='play';reset();clearTouch();spawnCD=999;walls=[];foes=[];p.x=130;p.y=145;p.dir=0;p.cd=0;
const deg=Math.PI/180;
let hit=0,total=0,drop=0;
fire=true;
for(const side of [-1,1])for(const dist of [100,155,200,230])for(const vel of [60,90,118])for(let a=0;a<=24;a+=2){
 const e={x:p.x+dist*Math.cos(a*deg),y:p.y+side*dist*Math.sin(a*deg),vx:0,vy:side*vel,r:13,hp:2};
 foes=[e];time+=1;let t=pilotAim(p,0,true);total++;
 if(!t)drop++;
 let dir=t?.dir||0;
 let vx=475*Math.cos(dir),vy=475*Math.sin(dir)-e.vy,dx=e.x-p.x-7*Math.cos(dir),dy=e.y-p.y-7*Math.sin(dir);
 if(Math.abs(dx*vy-dy*vx)/Math.hypot(vx,vy)<=17)hit++
}
console.log('constant lateral flight samples',total,'hit',hit,'no target',drop);
assert(hit>=250);
for(let i=0;i<=100;i++){
 let v=i/100;assert(stickSpeed(v)>=0&&stickSpeed(v)<=1);if(i)assert(stickSpeed(v)>=stickSpeed(v-.01))
}
for(const dx of [.1,.14,.26,.6,.9,1]){
 joy=[dx,0];const ghost={x:130,y:145,r:13,hp:4,dir:0};predictedMove(ghost,{x:dx,y:0},.016,[],[]);assert(Math.abs(ghost.x-130-170*.016*pilotInput().throttle)<.001)
}
fire=true;time+=1;walls=[];let tgt={x:300,y:145,r:13,hp:4};foes=[tgt]
assert(pilotAim(p,0,true));assert(pilotAim(p,26*deg,true));assert(!pilotAim(p,35*deg,true));assert(!pilotAim(p,26*deg,true));
assert(pilotAim(p,0,true));walls=[{x:185,y:128,k:'m'}];assert(!pilotAim(p,0,true));walls=[];assert(!pilotAim(p,Math.PI,true));
clearTouch();foes=[tgt];joy=[1,0];shots=[];p.cd=0;for(let i=0;i<5;i++)step(.016);assert.equal(shots.filter(b=>b.team==='player').length,0)
console.log('stick range, landscape gestures, guest prediction, lock release, manual fire OK')
}
{
sound=musicOn=false;level=1;link=null;coopMode=false;state='play';reset();clearTouch();spawnCD=999;walls=[];foes=[];p.x=230;p.y=160;p.dir=0;p.cd=0;
const stageEl=document.getElementById('battleStage');stageEl.getBoundingClientRect=()=>({top:18,left:5,right:361});f.offsetWidth=100
for(const w of [568,667,768,812,852,874,956,1024]){
 const h=stageEl.clientHeight=320;stageEl.clientWidth=w;j.offsetWidth=108;
 const evt=(x,y,id=8)=>({pointerId:id,button:0,preventDefault(){},clientX:5+x,clientY:18+y});
 const x=stageEl.skyStickX=Math.max(.136*w,.06*w+j.offsetWidth/2),y=.71*h;
 z.onpointerdown(evt(x,y));assert.equal(pilotInput().throttle,0);
 z.onpointermove(evt(x+120,y));assert.equal(joy[0],1);
 f.onpointerdown(evt(w-90,220,10));f.onpointermove(evt(w-90,180,10));assert.equal(dragAngle,-Math.PI/2);
 z.onpointermove(evt(x+65,y));assert.equal(joy[0],1);
 z.onpointermove(evt(x+2,y));assert.equal(pilotInput().throttle,0);
 z.onpointermove(evt(x-52,y));assert.equal(joy[0],-1);
 z.onpointermove(evt(x,y-80));assert.equal(joy[1],-1);
 z.onpointermove(evt(x,y+64));assert.equal(joy[1],1);
 assert.equal(j.style.left,undefined);assert.equal(j.style.top,undefined);
 z.onpointerup(evt(x,y));assert.equal(pilotInput().throttle,0);assert(fire);f.onpointerup(evt(w-90,180,10));assert(!fire);
 z.onpointerdown(evt(x-54,y));assert.equal(joy[0],-1);z.onpointercancel(evt(x,y));assert.equal(pilotInput().throttle,0)
}
document.documentElement.dataset.turnPhone='1'
fire=true;handlers.turn();assert(!fire);assert.equal(state,'paused')
document.documentElement.dataset.turnPhone='0'
handlers.turn();assert.equal(state,'paused')
state='play';link=mock('guest');fire=true;document.documentElement.dataset.turnPhone='1'
handlers.turn();assert(!fire);assert.equal(state,'play')
console.log('8 fixed stick layouts, reversal, recenter, dual input, cancellation OK')
}
`
const fs=require('fs'),vm=require('vm'),{createCanvas}=require('@napi-rs/canvas'),canvas=createCanvas(1404,648);canvas.getContext('2d').scale(1.5,1.5)
let noop=()=>{},els={},el=id=>els[id]??=new Proxy({style:{setProperty:noop,removeProperty:noop},dataset:{},getContext:()=>canvas.getContext('2d'),classList:{add:noop,toggle:noop,remove:noop},querySelector:el,querySelectorAll:()=>[],getBoundingClientRect:()=>({width:936,height:432,x:0,y:0}),hidden:true,value:'',innerHTML:''},{get:(a,k)=>a[k]??noop})
const handlers={}
let ctx={handlers,console,URL,URLSearchParams,location:new URL('https://local.invalid/'),performance,navigator:{},localStorage:{getItem:()=>null,setItem:noop},document:{body:el('body'),createElement:el,querySelector:el,getElementById:el,addEventListener:noop,querySelectorAll:()=>[]},setTimeout:noop,setInterval:noop,addEventListener:noop,requestAnimationFrame:noop,clearTimeout:noop,clearInterval:noop,innerWidth:936,innerHeight:432,matchMedia:()=>({matches:false,addEventListener:noop})}
els["#s21horizon"]=createCanvas(1404,648);
ctx.window=ctx
ctx.document.documentElement=el('html')
ctx.addEventListener=(type,fn)=>{if(type==='sky-layout-turn')handlers.turn=fn}
const file=process.argv[2]||require('node:path').resolve(__dirname,'../campaign.html'),path=require('path')
const src=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0]
const {Image,loadImage}=require('@napi-rs/canvas')
ctx.Image=class extends Image{set src(s){super.src=fs.readFileSync(path.join(path.dirname(file),s))}}
Object.assign(ctx,{fs,canvas,assert:require('assert'),delay:()=>new Promise(r=>setTimeout(r,90)),clearInterval:noop,clearTimeout:noop})
ctx.document.createElement=(name)=>name==='canvas'?createCanvas(1,1):el(name)
ctx.matchMedia=()=>({matches:true,addEventListener:noop})
const session=src.match(/const session=({role,code,token:randomHex.*?});/)[1].replace("randomHex()","'test'")
vm.runInNewContext(src.slice(0,src.indexOf('reset();cloudInit()'))+'const mock=(role,code="TEST22")=>('+session+');'+checks+'})();',ctx)
