// Chapter 3 fixed-seed pilots. Arguments: file, stages, seeds, read|hold|hunt, decision interval (frames), solo|ai.
const fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,n+'.cjs'),'utf8');
const chapter=read('chapter150'),file=process.argv[2]||'campaign.html',source=fs.readFileSync(file,'utf8');
// hold suppresses only the active pilot's ice-band dash. All other inputs use the same policy.
const nav=source.slice(source.indexOf('function routeToFire('),source.indexOf('function steerEnemy('))
 .replace('function routeToFire(e,target)','function headTo(e,target,rad)')
 .replace(/if\(dist>=\(isBase\(target\).*?\{end=i;break\}/,'if(dist<=rad){end=i;break}');
const opt={levels:process.argv[3]?process.argv[3].split(',').map(Number):Array.from({length:10},(_,i)=>i+21),seeds:(process.argv[4]||'61,63,65,70').split(',').map(Number),policy:process.argv[5]||'chase',slow:+(process.argv[6]||5),modes:process.argv[7]?[process.argv[7]==='ai']:[false,true]};
const checks='sound=musicOn=cloudEnabled=false;const {levels,seeds,policy,slow,modes}='+JSON.stringify(opt)+';'+nav+String.raw`
const oldtrace=traceEvent;let events={};traceEvent=(type,data)=>{events[type]=(events[type]||0)+1;oldtrace(type,data)};
let why='';const oldfinish=finish;finish=(win,reason)=>{why=reason;oldfinish(win,reason)};
function battle(n,ai,seed){
 let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 level=n;state='play';coopMode=ai;link=null;reset();clearTouch();
 const think=autopilot();why='';events={};
 const stamps=[];const orig=traceEvent;
 traceEvent=(type,data)=>{if(/strike_|frost_|ice_|cargo_pickup|waypoint|convoy_gate|ace_phase|iceHeart|escort_arrive/.test(type))stamps.push([type,+time.toFixed(2)]);orig(type,data)};
 for(let i=0;i<10800&&state==='play';i++){
  if(i%slow===0)think();
  step(1/30,false);
  assert(Number.isFinite(p.x+p.y+base.hp+p.hp+time));
 }
 traceEvent=orig;
 console.log(JSON.stringify({n,seed,ai,damage:events.damage||0,heal:events.heal||0,basehits:events.base_damage||0,time:+time.toFixed(1),kills,N,state,mark:polar.trialState()[0],hp:p.hp,b:baseMin(),tasks:missionObjects.filter(o=>o.done).length,why,stamps,px:Math.round(p.x),py:Math.round(p.y)}))
}
function autopilot(){
 let planAt=0,route=[],target,stuck=0,prior,stamp=0;
 return function think(){
  if(p.energy>=4&&p.hp<=2)healPlane('test');
  if(nearBase(p).hp<=3&&d(p,nearBase(p))<REPAIR_RADIUS&&p.energy>=REPAIR_COST)repair();
  const weight=e=>d(e,p)+(clearShot(p,e)?0:153)-(e.ace&&e.aceRecover>0?240:e.lock?155:e.support?90:0);
  const enemy=foes.slice().sort((a,b)=>weight(a)-weight(b))[0];
  const ace=foes.find(e=>e.ace),heart=ace?.ember;
  let site=heart||(cargo?base:missionObjects.find(taskReady));
  if(level===27&&!site&&!escortArrived&&(base.y>305||kills>=15&&base.y>177||kills>=40&&base.y>117||kills>=55))site=base;
  const aerial=site&&(site.type==='R'||site===heart);
  const destroy=site?.type==='D',safe=site===base?68:site?.type==='S'?23:32;
  const obj=site||enemy,lock=foes.some(e=>e.lock&&e.lock.at-time<.38&&['X','L'].includes(e.special)&&inBeam(e,p));
  const evade=lock||strike&&strike.at-time<.4&&d(p,strike)<STRIKE_RADIUS+p.r*.6;
  const shootAt=destroy&&clearShot(p,site)?site:enemy;
  if(!p.alt&&p.flightCD<=0&&(aerial&&d(p,site)<150||evade||stuck>1.2))toggle();
  if(p.alt&&!evade&&!aerial&&p.flight<.73&&navSafe(p,p.x,p.y))toggle();
  fire=!!shootAt&&!p.alt;dragAngle=shootAt?angle(p,shootAt):null;
  joy=[0,0];let dest;
  if(obj){
   const dist=d(p,obj),fight=!site||destroy;
   if(target!==obj||planAt<time){target=obj;route=fight?routeToFire(p,obj):headTo(p,obj,safe);planAt=time+.36}
   while(route.length&&d(route[0],p)<12)route.shift();
   if(p.alt&&dist>(fight?75:safe))dest=obj;
   else if(!fight&&dist>safe)dest=navLine(p,p,obj)?obj:route[0]||obj;
   else if(fight&&(!clearShot(p,obj)||dist>176))dest=route[0]||obj;
   else if(fight&&dist<(destroy?43:75))dest={x:p.x*2-obj.x,y:p.y*2-obj.y}
  }else if(d(p,base)>160)dest={x:base.x-54,y:base.y-45};
  if(dest){
   joy=[Math.cos(angle(p,dest))*.92,Math.sin(angle(p,dest))*.92];
   if(policy!=='hold'&&!p.dash&&!p.boost&&!p.alt&&Math.abs(iceLine()-p.y)<38&&time>=(p.iceCD||0)&&foes.length&&(!site||d(site,p)>105))dash()
  }
  // Optional practiced route. Read only visible targets and warning circles.
  if(policy==='hunt'){
   if(level===24&&destroy&&!foes.some(e=>d(site,e)<390)&&kills<N&&time<175)fire=false;
   if(level===29&&enemy&&!site&&!polar.achieved()&&time<155){
    const gap=d(p,enemy);
    if(!strike&&strikeNext-time<1.25&&gap<230&&!enemy.lock){joy=[Math.cos(angle(p,enemy)),Math.sin(angle(p,enemy))];if(gap<135)fire=false}
    if(strike&&d(enemy,strike)<92)fire=false
   }
  }
  stuck=dest&&prior&&d(prior,p)<3?stuck+time-stamp:0;stamp=time;prior={x:p.x,y:p.y}
 }
}
for(const seed of seeds)for(const ai of modes)for(const n of levels)battle(n,ai,seed);
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"))
 .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
 .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
new Function('checks','require','process','__dirname',footer)(checks,require,{argv:['node','test',file]},__dirname);
