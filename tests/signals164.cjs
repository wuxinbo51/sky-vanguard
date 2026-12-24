// Node + @napi-rs/canvas. Run from repository root with campaign.html or mobile-offline/index.html.
const checks=String.raw`
sound=musicOn=false;
function stage(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999;
}
function expect(id,tone){
 updateSignals();
 assert.equal($(id).dataset.signal,tone,id+' expected '+tone+' got '+$(id).dataset.signal);
 assert.equal($('ring'+id).hidden,!tone);
 assert(signalState.size<=2)
}
stage(1);p.energy=0;
for(const [hp,tone] of [[5,undefined],[4,'gold'],[3,'gold'],[2,'amber'],[1,'red']]){
 base.hp=hp;expect('repair',tone)
}
p.energy=3;p.y=90;expect('repair','red');p.y=base.y;expect('repair','jade');
repair();assert.equal(base.hp,2);expect('repair','amber');
city.storm=time+2;p.hp=1;expect('repair','jade');expect('heal','jade');assert(canTapHeal('banner'));
healPlane();assert.equal(p.hp,3);expect('heal');city.storm=0;
stage(2);Object.assign(p,{x:270,y:380,energy:7});secondary.hp=1;expect('repair','red');
p.x=664;expect('repair','jade');repair();assert.equal(secondary.hp,2);assert.equal(base.hp,5);
stage(3,'ai');Object.assign(p,{x:324,y:284,dir:-Math.PI/2});expect('height','ice');
p.alt=1;expect('height');p.alt=0;p.flightCD=1;expect('height');
p.flightCD=0;p.dir=Math.PI/2;expect('height');
p.dash=1;expect('dash');p.dash=0;time=2;expect('dash','ice');time=2.66;expect('dash');
stage(1);p.energy=4;foes=[{x:base.x,y:base.y-140,hp:1,vy:-20}];expect('turret');
foes[0].vy=20;expect('turret','gold');p.y=130;expect('turret');p.y=390;
p.energy=3;expect('turret');p.energy=4;turrets=[{},{}];expect('turret');turrets=[];
base.hp=1;p.hp=1;expect('heal','jade');expect('repair','jade');expect('turret');
p.frozen=1;updateSignals();assert.equal(signalState.size,0);p.frozen=0;expect('heal','jade');
state='paused';updateSignals();assert(!signalState.size);
stage(2,'host');p.hp=4;Object.assign(ally,{hp:2,energy:5});secondary.hp=2;expect('heal');
const packet=JSON.parse(JSON.stringify(linkSnapshot()));
link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
assert(link.started);expect('heal','jade');assert.equal(p.energy,5);
for(const mode of ['solo','ai','host'])for(let n=1;n<=100;n++){
 stage(n,mode);p.energy=10;p.hp=1;base.hp=1;
 updateSignals();assert.equal(signalState.size,2);hud();updateSignals();assert.equal(signalState.size,2);
 p.hp=0;updateSignals();assert.equal(signalState.size,0)
}
const sample=document.createElement('canvas');sample.width=sample.height=160;
const brush=sample.getContext('2d');
for(const id of signalIds){
 const s={id,tone:id==='repair'?'red':'ice',period:1.04};
 function frame(t,quiet){paintSignal(brush,s,t,quiet);return sample.toBuffer('image/png')}
 const a=frame(0,false),b=frame(.37,false);
 assert(!a.equals(b));assert(frame(.12,true).equals(frame(.43,true)));
 assert.equal(brush.getImageData(80,80,1,1).data[3],0)
}
console.log('Five cues, two priorities, free skills, dual bases, guest packet, 300 mode/level cases, animated and static pixels OK')
stage(12);assert(jade.run&&!missionObjects.length);expect('height');
stage(12,'host');assert(!jade.run&&missionObjects.length===3);Object.assign(p,{x:missionObjects[0].x,y:missionObjects[0].y});expect('height','ice')
stage(1);p.energy=4;foes=[{x:base.x,y:base.y-140,hp:1,vy:20}];expect('turret','gold');
foes[0].vy=-5;time=.2;expect('turret','gold');time=.51;expect('turret');
stage(1);p.energy=0;base.hp=1;let ctrl=$('repair');
const zone={x:310,y:200,r:55,el:ctrl};
shots=[{team:'enemy',x:311,y:200,vx:10,vy:0}];updatePadSight([zone],100);updateSignals();
assert.equal(ctrl.dataset.clear,'1');assert.equal(zone.alpha,.1);
shots=[];updatePadSight([zone],260);updateSignals();assert.equal(ctrl.dataset.clear,'0');expect('repair','red');
console.log('High rings, threat hysteresis, enemy bullets and visibility recovery OK')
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
