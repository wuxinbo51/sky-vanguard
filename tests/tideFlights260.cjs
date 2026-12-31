// node tests/tideFlights260.cjs campaign.html 51,55,60 61,63,65 read 5 [solo|ai]
// Flight sweep. Only the normal input actions are applied. No HP/goal changes.
// read seeks counter opportunities. plain defends normally. late ignores chapter cues.
// crown also returns to repair late in the sortie, using the game's normal energy and radius.
// gem seeks riskier alternate routes for the optional distinctions.
// reserve/recover/shoot test banking, missing, or shooting the first chain in stage 60.
// drift keeps the same strategy but varies aim by up to 9 degrees and direction by up to 6.
// It is a reproducible input perturbation only. It is not player data.
const fs=require('node:fs'),path=require('node:path');
function autopilot(policy='read'){
 let last,stuck=0,when=0,nextPlan=0,route=[],prior,cartY,parked=0;
 return function think(){
  if(p.hp<=0)return;
  if(p.energy>=4&&p.hp<=2)healPlane('test');
  const home=nearBase(p);
  const crown=policy==='crown';
  if(home.hp<=(crown?4:3)&&d(p,home)<REPAIR_RADIUS&&p.energy>=REPAIR_COST)repair();
  const weight=e=>d(e,p)+(clearShot(p,e)?0:155)-(e.ace&&e.aceRecover>0?235:e.lock?160:e.support?108:0);
  const enemy=foes.slice().sort((a,b)=>weight(a)-weight(b))[0];
  let site=cargo?home:missionObjects.find(taskReady);
  const sea=typeof tide!=='undefined'&&tide.active;
  const live=sea&&tide.inBattle;
  const z=live?tide.boss.view():{},act=z.mode;
  const s=sea?tide.reef.snapshot():[],gem=policy==='gem',look=gem||crown||['recover','reserve','shoot'].includes(policy)||policy==='read'||policy==='drift',warn=policy!=='late';
  if(look&&sea&&level===56&&site?.i===2&&taskReady(missionObjects[3]))site=missionObjects[3];
  if(level===59&&!escortArrived&&!site&&(!enemy||time-parked<.95||d(p,base)>152)){
   if(base.y!==cartY){cartY=base.y;parked=time}
   site=base
  }
  if(crown&&!site&&p.energy>=REPAIR_COST&&kills>=N-17&&(!enemy||!enemy.lock&&d(enemy,p)>145)){
   const damaged=targets().filter(b=>b.hp<5).sort((a,b)=>a.hp-b.hp)[0];
   if(damaged&&!docked())site=damaged
  }
  const cut=look&&(act===9||act===7||z.armed===1&&!(gem&&z.last)),lure=look&&act===3;
  const focus=z.armed===1||act===9&&gem?{x:z.tx,y:z.ty}:{x:z.x,y:z.y};
  if(lure||cut)site=focus;
  if(look&&sea&&level===52&&cargo&&!s[0])site={x:432,y:277};
  if(look&&sea&&level===53&&s[1]>time)site=missionObjects[s[2]];
  if(look&&act===6&&p.y>z.y-16)site={x:z.x,y:Math.max(151,Math.min(315,p.y))};
  if(look&&sea&&level===59&&s[9]>0&&!s[11]&&time<s[9]+3.25)site={x:s[10],y:Math.max(115,Math.min(304,p.y))};
  const mine=look&&sea&&tide.medusa.live&&(!site||tide.medusa.left<2.4&&!cargo&&level!==53);
  if(mine)site=tide.medusa.point();
  const cross=look&&sea&&tide.reef.crossing?.();
  const rescue=cross?.kind===3;
  if(rescue||cross?.kind===2&&cargo&&!s[0])site=cross;
  if(gem&&level===57&&missionObjects.some(taskReady))site=missionObjects.find(taskReady);
  const raider=look&&sea&&tide.ambush?.live&&tide.ambush.point();
  // Leave time to deflect attacks via the level's own objectives first.
  const defend=raider&&!rescue&&!mine&&(!site&&!cargo||raider.left<2.6);
  if(defend)site=raider;
  const aerial=site?.type==='R',destroy=site?.type==='D',toBase=site===base||!!secondary&&site===secondary;
  const safe=toBase?Math.min(REPAIR_RADIUS-14,68):site?.type==='S'?22:31;
  const obj=site||enemy,fight=!site||destroy;
  const beam=foes.some(e=>e.lock&&e.lock.at-time<=.42&&['X','L'].includes(e.special)&&inBeam(e,p));
  const under=look&&sea?tide.danger?.(p)??Infinity:Infinity;
  const warning=sea?(live?tide.boss.danger(p):Math.min(under,tide.reef.danger(p))):Infinity;
  const parry=look&&level===55&&act>=4&&act<=5&&!p.alt&&(z.live||z.last&&gem)&&(!p.dash||p.boost>0)&&(z.armed!==1||z.last&&gem);
  const imminent=warn&&warning<.49&&!parry;
  const third=level===60&&z.stage===3&&act===7;
  const delay=third&&policy==='recover'&&!z.extra&&z.pearls===2&&home.hp>=2;
  const spend=policy==='shoot'?false:['reserve','recover'].includes(policy)?z.extra&&z.seconds>.7:true;
  const surge=act===7&&look&&z.pearls===2&&!p.alt&&!p.dash&&spend;
  const evade=beam||imminent||strike&&strike.at-time<=.42&&d(p,strike)<STRIKE_RADIUS+p.r*.6;
  const shootAt=defend||rescue||mine?site:surge||delay||act===9&&gem?null:lure||cut?focus:destroy&&clearShot(p,site)?site:enemy;
  if(!p.alt&&p.flightCD<=0&&(aerial&&d(p,site)<(level===51&&look&&!(site.i%2)?58:145)||evade||stuck>1.2))toggle();
  if(p.alt&&!evade&&(!aerial&&p.flight<.74||level===51&&look&&aerial&&site.i%2===0&&p.flight<.56&&d(p,site)>64)&&navSafe(p,p.x,p.y))toggle();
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
  if(parry){
   const dx=z.bx-z.ax,dy=z.by-z.ay,a=z.last?.35:clamp(((p.x-z.ax)*dx+(p.y-z.ay)*dy)/Math.max(1,dx*dx+dy*dy),.2,.88);
   const g={x:z.ax+a*dx,y:z.ay+a*dy};
   dest=d(p,g)>5?g:null;
   if(warning<.1&&d(p,enemy)<100&&p.dash<=0)dash()
  }else if(look&&!z.armed&&act===4&&!p.alt&&warning<1.5){
   const r=angle({x:z.ax,y:z.ay},{x:z.bx,y:z.by})+(p.y>305?-1:1)*Math.PI/2;
   dest={x:p.x+90*Math.cos(r),y:p.y+90*Math.sin(r)}
  }
  // Approach a moving hull from the side. Cut across its bow only after
  // the plane has cleared the solid radius, at either altitude.
  if(dest&&mod('e')&&d(p,base)<45&&d(dest,base)>44&&
     segmentHit(p.x,p.y,dest.x,dest.y,base,35)){
   const a=angle(base,p),side=Math.sign(Math.sin(angle(base,dest)-a))||1;
   dest={x:base.x+55*Math.cos(a+.76*side),y:base.y+55*Math.sin(a+.76*side)}
  }
  if(dest){
   // Brake near a navigation waypoint to avoid oscillating across it at 3 Hz.
   const speed=Math.min(.92,Math.max(.28,d(p,dest)/Math.max(1,(time-when)*185)));
   joy=[Math.cos(angle(p,dest))*speed,Math.sin(angle(p,dest))*speed]
  }
  if(look&&!p.dash&&!p.boost&&!p.alt&&
   ((defend||mine)&&d(p,site)<61||cut&&!z.readyIn&&!parry&&(!third||spend)&&d(p,focus)<61||!parry&&warning<.21||level===53&&s[1]>time&&d(p,site)<75||
    under<1.34||cross&&d(p,cross)<55||level===58&&!gem&&cargo&&!s[4]))dash();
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
function trials({levels,seeds,policy,slow,modes,roundtrip}){
 sound=musicOn=cloudEnabled=false;
 const record=traceEvent,done=finish;
 let why,events,stamps;
 traceEvent=(type,data)=>{
  events[type]=(events[type]||0)+1;
  if(type==='damage')stamps.push([type,+time.toFixed(2),data?.source||'bullet']);
  if(/^(tide_|ace_|convoy|cart|waypoint|cargo|escort|heat|fire_|ash_)/.test(type))stamps.push([type,+time.toFixed(2),data?.phase??data?.stage,data?.kind].filter(q=>q!==undefined));
  record(type,data)
 };
 finish=(win,whyText)=>{why=whyText;done(win,whyText)};
 for(const seed of seeds)for(const ai of modes)for(const n of levels){
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  events={};stamps=[];why='';
  level=n;state='play';coopMode=ai;link=null;reset();clearTouch();
  assert(n>=51&&n<=60);
  let entry=0,end=0,bmin=baseMin(),hpmin=p.hp;
  const think=autopilot(policy);
  for(let i=0;i<12600&&state==='play';i++){
   if(i%slow===0)think();
   step(1/30,false);
   if(roundtrip){
    // Revalidate live packets of every major transition on a separate test run.
    const a=tide.snapshot(),b=JSON.parse(JSON.stringify(a));
    b[1]=tide.mark(n)[1];tide.read(b);
    assert(tide.achieved(),'bad tide frame '+JSON.stringify({n,time,a}));tide.read(a)
   }
   if(bossStage()){
    if(!entry&&foes.some(e=>e.ace))entry=time;
    else if(entry&&!end&&!foes.some(e=>e.ace))end=time
   }
   bmin=Math.min(bmin,baseMin());hpmin=Math.min(hpmin,p.hp);
   assert(Number.isFinite(p.x+p.y+base.hp+p.hp+time));
  }

  const crown=state==='win'&&baseMin()===5&&events.tide_medal&&(events.tide_challenge||events.tide_diamond);
  if(policy==='crown'&&crown)assert(tide.honored(n),'missing earned crown '+n);
  if(state==='win'){assert.equal(kills,N);assert(objectiveDone());if(n===59)assert(escortArrived)}
  console.log(JSON.stringify({n,seed,ai,policy,slow,time:+time.toFixed(1),kills,N,state,why,
   crown:!!crown,diamond:events.tide_diamond||0,hp:p.hp,b:baseMin(),bmin,hpmin,medal:events.tide_medal||0,mastery:events.tide_challenge||0,damage:events.damage||0,basehits:events.base_damage||0,heal:events.heal||0,repair:events.repair||0,
   bossAt:+entry.toFixed(2),boss:entry?+((end||time)-entry).toFixed(2):0,tasks:missionObjects.filter(o=>o.done).length,arrived:escortArrived,
   dashes:events.dash||0,px:Math.round(p.x),py:Math.round(p.y),stamps,...(state==='play'?{unmet:missionObjects.filter(o=>!o.done),enemies:foes.map(e=>[e.kind,e.x,e.y,e.hp]),base:[base.x,base.y],snapshot:typeof tide!=='undefined'?tide.snapshot():null}:{} )}))
 }
}
if(require.main===module){
 const file=process.argv[2]||'campaign.html',src=fs.readFileSync(file,'utf8');
 const levels=(process.argv[3]||'51,52,53,54,55,56,57,58,59,60').split(',').map(Number);
 const seeds=(process.argv[4]||'61,63,65,70').split(',').map(Number);
 const policy=process.argv[5]||'read',slow=+(process.argv[6]||5),modes=process.argv[7]?[process.argv[7]==='ai']:[false,true];
 if(!levels.every(n=>Number.isInteger(n)&&n>=51&&n<=60)||!seeds.every(Number.isInteger)||!['read','plain','late','drift','gem','crown','reserve','recover','shoot'].includes(policy)||!Number.isInteger(slow)||slow<1||process.argv[7]&&!['solo','ai'].includes(process.argv[7]))throw Error('Check stages, seeds, read|plain|late|drift|gem|crown|reserve|recover|shoot, interval and optional solo|ai');
 const checks=pilotSource(src)+';('+trials.toString()+')('+JSON.stringify({levels,seeds,policy,slow,modes,roundtrip:process.env.TIDE_ROUNDTRIP==='1'})+');';
 const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
 const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"))
  .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
  .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
 new Function('checks','require','process','__dirname',footer)(checks,require,{argv:['node','test',file]},__dirname)
}
