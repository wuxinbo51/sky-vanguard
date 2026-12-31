// node tests/zenithFlights300.cjs campaign.html 91,95,100 11,12,13 read 5 [solo|ai]
// No alterations to player stats, stage counters or game RNG outside deterministic seeding.
// read targets counters, shoot prefers ranged responses, gem seeks risk routes,
// crown conserves energy for repairs, plain defends without new tactics,
// late ignores danger, anchor shoots only the boss once unlocked.
// scatter & mix skip one prompt in three. drift adds 9 degree aim and 6 degree steering error.
// guard reads the bonus ember, defends the home ring and shoots a pursuing light source. guarddrift adds the drift errors.
// ZENITH_ROUNDTRIP=1 validates every frame. ZENITH_HOST=1 adds simulated co-op inputs.
const fs=require('node:fs'),path=require('node:path');
function autopilot(policy='read',decisionSeed=1){
 let miss=0,jitter=Math.imul(decisionSeed,2654435761)>>>0;
 let last,stuck=0,when=0,nextPlan=0,route=[],prior,seen=0,previous=-1;
 return function think(){
  if(p.hp<=0)return;
  if(policy==='anchor'&&zenith.inBattle&&!lockedBoss()){joy=[0,0];fire=true;dragAngle=angle(p,zenith.boss.view().e);return}
  if(p.energy>=4&&p.hp<=2)healPlane('test');
  const home=nearBase(p);
  const crown=policy==='crown';
  if(home.hp<=(crown?4:3)&&d(p,home)<REPAIR_RADIUS&&p.energy>=REPAIR_COST)repair();
  const weight=e=>d(e,p)+(clearShot(p,e)?0:155)-(e.ace&&e.aceRecover>0?235:e.lock?160:e.support?108:0);
  const enemy=foes.slice().sort((a,b)=>weight(a)-weight(b))[0];
  let site=cargo?home:missionObjects.find(taskReady);
  if(!site&&mod('e')&&!escortArrived&&(!enemy||d(enemy,base)>180))site=base;

  const live=zenith.inBattle,z=live?zenith.boss.view():{},act=z.mode;
  const prompt=live?z.turn*10+z.round:zenith.works.view()?zenith.works.snapshot()[1]:null;
  if(prompt!==null&&prompt!==previous){
   if(policy==='scatter'&&seen%3===0){
    jitter=(Math.imul(jitter,1664525)+1013904223)>>>0;
    miss=seen+1+Math.floor(3*jitter/4294967296)
   }
   seen++;previous=prompt
  }
  const guard=policy==='guard'||policy==='guarddrift',gem=policy==='gem',look=guard||policy==='scatter'&&(seen!==miss||z.sosHits)||policy==='mix'&&(seen%3!==1||z.sosHits)||gem||crown||policy==='shoot'||policy==='read'||policy==='drift',warn=policy!=='late';
  if(crown&&!site&&p.energy>=REPAIR_COST&&kills>=N-17&&(!enemy||!enemy.lock&&d(enemy,p)>145)){
   const damaged=targets().filter(b=>b.hp<5).sort((a,b)=>a.hp-b.hp)[0];
   if(damaged&&!docked())site=damaged
  }
  const gate=live&&look&&(act===3||act===5);
  const street=look&&!live&&zenith.works.view();
  const target=gem&&street?.express?{...street,...street.express}:street;
  const charged=gate&&(gem||crown)&&z.last&&z.round===z.total&&z.chain===z.total-1;
  const backOff=charged&&act===5&&z.held&&z.sparkIn>.14;
  if(target)site=target;
  const center=guard&&level===99&&!site&&zenith.works.homeTarget?.();
  if(center&&d(center,p)<(center.left+.17)*178+63&&base.shield<center.left+.04)site=center;
  if(guard&&level===94&&target?.ember&&target.caught>=2&&time-target.start<1.64)site=target.ember;
  if(gate)site=backOff?{x:z.crown.x+z.side*78,y:z.crown.y+15}:z;
  const aerial=site?.type==='R'||target?.action==='fly',destroy=site?.type==='D',toBase=site===base||!!secondary&&site===secondary;
  const safe=toBase?Math.min(REPAIR_RADIUS-14,68):gate?15:site?.type==='S'||target?21:31;
  const obj=site||enemy,fight=!site||destroy;
  const beam=foes.some(e=>e.lock&&e.lock.at-time<=.42&&['X','L'].includes(e.special)&&inBeam(e,p));
  const warning=live?zenith.boss.danger(p):zenith.works.danger(p);
  const evade=(beam||warn&&warning<.48||strike&&strike.at-time<=.42&&d(p,strike)<STRIKE_RADIUS+p.r*.6);
  const rescue=look&&z.sosHits?{x:z.sosX,y:z.sosY}:null;
  const waitGem=charged&&act===3||gem&&target&&(target.kind===3||[6,7].includes(target.kind)&&target.step>0);
  const tap=target?.action==='fire'&&!waitGem;
  const shootAt=rescue||z.comet||(guard&&z.hunt?.active&&z.hunt)|| (tap?target:gate&&act===3&&(policy==='shoot'||z.seconds<.83&&d(p,site)>112)?z:destroy&&clearShot(p,site)?site:enemy);
  if(!p.alt&&p.flightCD<=0&&(aerial&&site&&d(p,site)<(target?186:127)||evade||stuck>1.2))toggle();
  if(p.alt&&!evade&&!aerial&&(target||live||p.flight<.74)&&navSafe(p,p.x,p.y))toggle();
  fire=!!shootAt&&!p.alt&&!waitGem;dragAngle=shootAt?angle(p,shootAt):null;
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

  if(gate||target){
   if(d(p,site)<=safe)dest=null;
   else if(live||navLine(p,p,site))dest=site
  }
  if(dest){
   // Brake near a navigation waypoint to avoid oscillating across it at 3 Hz.
   const speed=Math.min(.92,Math.max(.28,d(p,dest)/Math.max(1,(time-when)*185)));
   joy=[Math.cos(angle(p,dest))*speed,Math.sin(angle(p,dest))*speed]
  }

  if(look&&p.dash<=0&&!p.boost){
   const near=target&&d(p,target);
   if(!gate&&!target&&!live&&!p.alt&&!site&&enemy&&d(p,enemy)<232&&zenith.tether.view()?.ready)dash();
   if(guard&&live&&z.hunt?.active&&!p.alt&&zenith.boss.pursuit(p)<=.25||
      gate&&!z.fork&&!backOff&&policy!=='shoot'&&(act===3||z.held)&&!p.alt&&!z.readyIn&&(!charged||z.spark)&&d(p,site)<(charged?80:61)||
      target&&(gem||target.action==='dash')&&!!p.alt===(target.action==='fly')&&near<62||
      !p.alt&&warning<.21&&!gate)dash()
  }
  if(policy==='drift'||policy==='guarddrift'){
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
function trials({levels,seeds,policy,slow,modes,roundtrip,host}){
 sound=musicOn=cloudEnabled=false;
 const record=traceEvent,done=finish;
 let why,events,stamps;
 traceEvent=(type,data)=>{
  events[type]=(events[type]||0)+1;
  if(type==='damage')stamps.push([type,+time.toFixed(2),data?.source||'bullet']);
  if(/^(zenith_|ace_|convoy|cart|waypoint|cargo|escort|heat|fire_|ash_)/.test(type))stamps.push([type,+time.toFixed(2),data?.phase??data?.stage,data?.kind].filter(q=>q!==undefined));
  record(type,data)
 };
 finish=(win,whyText)=>{why=whyText;done(win,whyText)};
 for(const seed of seeds)for(const ai of modes)for(const n of levels){
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  events={};stamps=[];why='';
  level=n;state='play';coopMode=ai;link=host?mock('host'):null;
  if(host){Object.assign(link,{round:1,started:true,connected:true});coopMode=true}
  reset();clearTouch();
  assert(n>=91&&n<=100);
  let entry=0,end=0,bmin=baseMin(),hpmin=p.hp;
  const think=autopilot(policy,seed);
  for(let i=0;i<12600&&state==='play';i++){
   if(i%slow===0){
    think();
    if(host){
     const a=i/30,other=ally;
     const aim=foes.slice().sort((b,c)=>d(other,b)-d(other,c))[0];
     link.input={x:Math.cos(a*2.8)*.58,y:Math.sin(a*2.8)*.58,fire:true,aim:aim?angle(other,aim):null};
     link.inputSeq++;link.lastInput=performance.now()
    }
   }
   step(1/30,false);
   if(roundtrip){
    if(host){
     const pkt=JSON.parse(JSON.stringify(compactFrame(link,linkSnapshot())));
     assert.deepEqual(pkt.zenith,JSON.parse(JSON.stringify(zenith.snapshot())))
    }
    // Revalidate live packets of every major transition on a separate test run.
    const a=zenith.snapshot(),b=JSON.parse(JSON.stringify(a));
    const wire=JSON.parse(JSON.stringify(a,(k,v)=>typeof v==='number'?Math.round(v*100)/100:v));
    assert(zenith.read(wire),'invalid rounded wire '+JSON.stringify({n,time,wire}));
    b[1]=zenith.mark(n)[1];zenith.read(b);
    assert(zenith.achieved(),'bad zenith frame '+JSON.stringify({n,time,a}));zenith.read(a)
   }
   if(bossStage()){
    if(!entry&&foes.some(e=>e.ace))entry=time;
    else if(entry&&!end&&!foes.some(e=>e.ace))end=time
   }
   bmin=Math.min(bmin,baseMin());hpmin=Math.min(hpmin,p.hp);
   assert(Number.isFinite(p.x+p.y+base.hp+p.hp+time));
  }

  const crown=state==='win'&&baseMin()===5&&events.zenith_medal&&(events.zenith_challenge||events.zenith_diamond);
  if(policy==='crown'&&crown)assert(zenith.honored(n),'missing earned crown '+n);
  if(state==='play'&&!zenith.prior)assert.fail('sortie timed out '+JSON.stringify({n,seed,ai,policy,slow,kills,targets:foes.map(e=>[e.x,e.y,e.hp])}));
  if(state==='win'&&zenith.tether.earned)assert(zenith.paired(n));
  if(state==='win'){assert.equal(kills,N);assert(objectiveDone())}
  console.log(JSON.stringify({n,seed,ai,policy,slow,time:+time.toFixed(1),kills,N,state,why,
   cover:events.zenith_cover||0,paired:state==='win'&&zenith.tether.earned,crown:!!crown,diamond:events.zenith_diamond||0,hp:p.hp,b:baseMin(),bmin,hpmin,medal:events.zenith_medal||0,mastery:events.zenith_challenge||0,damage:events.damage||0,basehits:events.base_damage||0,heal:events.heal||0,repair:events.repair||0,
   bossAt:+entry.toFixed(2),boss:entry?+((end||time)-entry).toFixed(2):0,tasks:missionObjects.filter(o=>o.done).length,
   dashes:events.dash||0,px:Math.round(p.x),py:Math.round(p.y),stamps,...(state==='play'?{unmet:missionObjects.filter(o=>!o.done),enemies:foes.map(e=>[e.kind,e.x,e.y,e.hp]),base:[base.x,base.y],snapshot:zenith.prior?null:zenith.snapshot()}:{} )}))
 }
}
if(require.main===module){
 const file=process.argv[2]||'campaign.html',src=fs.readFileSync(file,'utf8');
 const levels=(process.argv[3]||'91,92,93,94,95,96,97,98,99,100').split(',').map(Number);
 const seeds=(process.argv[4]||'81,83,85,90').split(',').map(Number);
 const policy=process.argv[5]||'read',slow=+(process.argv[6]||5),modes=process.argv[7]?[process.argv[7]==='ai']:[false,true];
 if(!levels.every(n=>Number.isInteger(n)&&n>=91&&n<=100)||!seeds.every(Number.isInteger)||!['read','guard','guarddrift','plain','late','drift','gem','crown','shoot','mix','scatter','anchor'].includes(policy)||!Number.isInteger(slow)||slow<1||process.argv[7]&&!['solo','ai'].includes(process.argv[7]))throw Error('Check stages, seeds, read|guard|guarddrift|plain|late|drift|gem|crown|shoot|mix|scatter|anchor, interval and optional solo|ai');
 // The previous HTML had no chapter counters or chapter-specific rewards.
 // Compare only the same objective-and-defense pilot on that original version.
 const prior=!src.includes('const zenith=(()=>{');
 if(prior&&(policy!=='plain'||process.env.ZENITH_HOST||process.env.ZENITH_ROUNDTRIP))throw Error('use plain for legacy');
 const adapter=prior?'const zenith={prior:true,inBattle:false,works:{view:()=>null,danger:()=>Infinity},tether:{earned:false}};':'';
 const checks=adapter+pilotSource(src)+';('+trials.toString()+')('+JSON.stringify({levels,seeds,policy,slow,modes,roundtrip:process.env.ZENITH_ROUNDTRIP==='1'||process.env.ZENITH_HOST==='1',host:process.env.ZENITH_HOST==='1'})+');';
 const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
 const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"))
  .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
  .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
 new Function('checks','require','process','__dirname',footer)(checks,require,{argv:['node','test',file]},__dirname)
}
