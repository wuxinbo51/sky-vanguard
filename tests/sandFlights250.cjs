// node tests/sandFlights250.cjs campaign.html 41,45,50 61,63,65 read 5 [solo|ai]
// Flight sweep. Only the normal input actions are applied. No HP/goal changes.
// read seeks counter opportunities. plain defends normally. late ignores chapter cues.
// drift keeps the same strategy but varies aim by up to 9 degrees and direction by up to 6.
// It is a reproducible input perturbation only. It is not player data.
const fs=require('node:fs'),path=require('node:path');
function autopilot(policy='read'){
 let last,stuck=0,when=0,nextPlan=0,route=[],prior,cartY,parked=0;
 return function think(){
  if(p.hp<=0)return;
  if(p.energy>=4&&p.hp<=2)healPlane('test');
  const home=nearBase(p);
  if(home.hp<=3&&d(p,home)<REPAIR_RADIUS&&p.energy>=REPAIR_COST)repair();
  const weight=e=>d(e,p)+(clearShot(p,e)?0:155)-(e.ace&&e.aceRecover>0?235:e.lock?160:e.support?108:0);
  const enemy=foes.slice().sort((a,b)=>weight(a)-weight(b))[0];
  let site=cargo?home:missionObjects.find(taskReady);
  const s=typeof dunes==='undefined'?[]:dunes.snapshot()||[],act=s[0],look=policy==='read'||policy==='drift',warn=policy!=='late';
  if(level===47&&!escortArrived&&!site&&(!enemy||time-parked<.95||d(p,base)>162)){
   if(base.y!==cartY){cartY=base.y;parked=time}
   site=base
  }
  const bait=look&&act===2,orb=look&&act===6;
  const focus={x:s[3],y:s[4]};
  if(bait||orb)site=focus;
  const front=look&&s[8]>time&&s[8]-time<3.7;
  if(front)site={x:Math.max(295,Math.min(632,p.x)),y:s[31]};
  const aerial=site?.type==='R',destroy=site?.type==='D',toBase=site===base||!!secondary&&site===secondary;
  const safe=toBase?Math.min(REPAIR_RADIUS-14,68):site?.type==='S'?22:31;
  const obj=site||enemy,fight=!site||destroy;
  const beam=foes.some(e=>e.lock&&e.lock.at-time<=.42&&['X','L'].includes(e.special)&&inBeam(e,p));
  const imminent=warn&&s.length&&dunes.danger(p)<.56;
  const evade=beam||imminent||strike&&strike.at-time<=.42&&d(p,strike)<STRIKE_RADIUS+p.r*.6;
  const shootAt=orb?focus:destroy&&clearShot(p,site)?site:enemy;
  if(!p.alt&&p.flightCD<=0&&(aerial&&d(p,site)<145||evade||stuck>1.2))toggle();
  if(p.alt&&!evade&&!aerial&&p.flight<.74&&navSafe(p,p.x,p.y))toggle();
  fire=!!shootAt&&!p.alt;dragAngle=shootAt?angle(p,shootAt):null;
  joy=[0,0];let dest;
  if(obj){
   const dist=d(p,obj);
   if(prior!==obj||nextPlan<time){
    prior=obj;nextPlan=time+.38;
    route=fight?routeToFire(p,obj):headTo(p,obj,safe)
   }
   while(route.length&&d(route[0],p)<Math.max(12,(time-when)*94))route.shift();
   if(p.alt&&dist>(fight?75:safe))dest=obj;
   else if(toBase&&p.y<obj.y&&dist<safe+22)dest={x:obj.x+(p.x<obj.x?-65:65),y:obj.y+28};
   else if(!fight&&dist>safe)dest=navLine(p,p,obj)?obj:route[0]||obj;
   else if(fight&&(!clearShot(p,obj)||dist>178))dest=route[0]||obj;
   else if(fight&&dist<(destroy?43:72))dest={x:p.x*2-obj.x,y:p.y*2-obj.y}
  }else if(d(p,home)>152)dest={x:home.x-58,y:home.y-42};
  if(imminent&&!p.alt&&!p.boost&&act===3)dest={x:2*p.x-focus.x,y:2*p.y-focus.y};
  if(dest){
   // Brake near a navigation waypoint to avoid oscillating across it at 3 Hz.
   const speed=Math.min(.92,Math.max(.28,d(p,dest)/Math.max(1,(time-when)*185)));
   joy=[Math.cos(angle(p,dest))*speed,Math.sin(angle(p,dest))*speed]
  }
  const stream=s[8]?s[31]:level===41?264:level===43?197:level===47?base.y-58:210;
  if(look&&!p.dash&&!p.boost&&!p.alt&&
   (orb&&d(p,focus)<55||imminent&&dunes.danger(p)<.22||[41,43,46,47].includes(level)&&Math.abs(p.y-stream)<=35&&s[18]<=time&&(level!==41||cargo||front)))dash();
  if(policy==='drift'){
   const da=.10472*Math.sin(6.3*time+level),co=Math.cos(da),si=Math.sin(da);
   joy=[joy[0]*co-joy[1]*si,joy[0]*si+joy[1]*co];
   if(dragAngle!==null)dragAngle+=.15708*Math.sin(5.7*time+level)
  }
  stuck=dest&&last&&d(last,p)<3?stuck+time-when:0;when=time;last={x:p.x,y:p.y}
 }
}
function pilotSource(src){
 const nav=src.slice(src.indexOf('function routeToFire('),src.indexOf('function steerEnemy('))
 .replace('function routeToFire(e,target)','function headTo(e,target,rad)')
 .replace(/if\(dist>=\(isBase\(target\).*?\{end=i;break\}/,'if(dist<=rad){end=i;break}');
 if(!nav.includes('function headTo')||!nav.includes('dist<=rad'))throw Error('Check grid route helper');
 return nav+'\n'+autopilot.toString()+'\n'
}
module.exports={pilotSource};
function trials({levels,seeds,policy,slow,modes}){
 sound=musicOn=cloudEnabled=false;
 const record=traceEvent,done=finish;
 let why,events,stamps;
 traceEvent=(type,data)=>{
  events[type]=(events[type]||0)+1;
  if(type==='damage')stamps.push([type,+time.toFixed(2),data?.source||'bullet']);
  if(/^(sand_|ace_|convoy|cart|waypoint|cargo|escort|heat|fire_|ash_)/.test(type))stamps.push([type,+time.toFixed(2),data?.phase??data?.stage,data?.kind].filter(q=>q!==undefined));
  record(type,data)
 };
 finish=(win,whyText)=>{why=whyText;done(win,whyText)};
 for(const seed of seeds)for(const ai of modes)for(const n of levels){
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  events={};stamps=[];why='';
  level=n;state='play';coopMode=ai;link=null;reset();clearTouch();
  assert(n>=41&&n<=50);
  let entry=0,end=0,bmin=baseMin(),hpmin=p.hp;
  const think=autopilot(policy);
  for(let i=0;i<12600&&state==='play';i++){
   if(i%slow===0)think();
   step(1/30,false);
   if(bossStage()){
    if(!entry&&foes.some(e=>e.ace))entry=time;
    else if(entry&&!end&&!foes.some(e=>e.ace))end=time
   }
   bmin=Math.min(bmin,baseMin());hpmin=Math.min(hpmin,p.hp);
   assert(Number.isFinite(p.x+p.y+base.hp+p.hp+time));
  }

  if(state==='win'){assert.equal(kills,N);assert(objectiveDone());if(n===47)assert(escortArrived)}
  console.log(JSON.stringify({n,seed,ai,policy,slow,time:+time.toFixed(1),kills,N,state,why,
   hp:p.hp,b:baseMin(),bmin,hpmin,gust:events.sand_gust||0,medal:events.sand_medal||0,flips:events.sand_mirror||0,damage:events.damage||0,basehits:events.base_damage||0,heal:events.heal||0,repair:events.repair||0,
   bossAt:+entry.toFixed(2),boss:entry?+((end||time)-entry).toFixed(2):0,tasks:missionObjects.filter(o=>o.done).length,arrived:escortArrived,
   dashes:events.dash||0,px:Math.round(p.x),py:Math.round(p.y),stamps,...(state==='play'?{unmet:missionObjects.filter(o=>!o.done),enemies:foes.map(e=>[e.kind,e.x,e.y,e.hp]),base:[base.x,base.y],snapshot:typeof dunes!=='undefined'?dunes.snapshot():null}:{} )}))
 }
}
if(require.main===module){
 const file=process.argv[2]||'campaign.html',src=fs.readFileSync(file,'utf8');
 const levels=(process.argv[3]||'41,42,43,44,45,46,47,48,49,50').split(',').map(Number);
 const seeds=(process.argv[4]||'61,63,65,70').split(',').map(Number);
 const policy=process.argv[5]||'read',slow=+(process.argv[6]||5),modes=process.argv[7]?[process.argv[7]==='ai']:[false,true];
 if(!levels.every(n=>Number.isInteger(n)&&n>=41&&n<=50)||!seeds.every(Number.isInteger)||!['read','plain','late','drift'].includes(policy)||!Number.isInteger(slow)||slow<1||process.argv[7]&&!['solo','ai'].includes(process.argv[7]))throw Error('Check stages, seeds, read|plain|late|drift, interval and optional solo|ai');
 const checks=pilotSource(src)+';('+trials.toString()+')('+JSON.stringify({levels,seeds,policy,slow,modes})+');';
 const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
 const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"))
  .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
  .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
 new Function('checks','require','process','__dirname',footer)(checks,require,{argv:['node','test',file]},__dirname)
}
