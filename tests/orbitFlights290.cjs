// node tests/orbitFlights290.cjs campaign.html 81,85,90 81,83,85 read 5 [solo|ai]
// Flight sweep. Only the normal input actions are applied. No HP/goal changes.
// read seeks counter opportunities. plain defends normally. late ignores chapter cues.
// crown also returns to repair late in the sortie, using the game's normal energy and radius.
// gem seeks riskier alternate routes for the optional distinctions.
// moon aims to intercept bullets on the satellite tether and shelter in the lunar shadow on 90.
// mix skips one in three prompts including an occasional round of the boss.
// scatter changes the skipped position in each triple, independently of game RNG.
// Otherwise the meteor and the two tow prompts on 87 can fall into lockstep.
// weave chooses the beam, uses the sling, then alternates shadow and corona.
// anchor aims only at the boss body after unlocking it.
// ORBIT_ROUNDTRIP=1 checks each frame. ORBIT_HOST=1 feeds simulated guest inputs
// and checks the compact snapshots too. Choose solo to run one local test host.
// shoot uses cannon fire against the blades and the moving shelter against sunlight.
// drift keeps the same strategy but varies aim by up to 9 degrees and direction by up to 6.
// It is a reproducible input perturbation only. It is not player data.
const fs=require('node:fs'),path=require('node:path');
function autopilot(policy='read',decisionSeed=1){
 let miss=0,jitter=Math.imul(decisionSeed,2654435761)>>>0;
 let last,stuck=0,when=0,nextPlan=0,route=[],prior,seen=0,previous=-1;
 return function think(){
  if(p.hp<=0)return;
  if(policy==='anchor'&&orbit.inBattle&&!lockedBoss()){joy=[0,0];fire=true;dragAngle=angle(p,orbit.boss.view().e);return}
  if(p.energy>=4&&p.hp<=2)healPlane('test');
  const home=nearBase(p);
  const crown=policy==='crown';
  if(home.hp<=(crown?4:3)&&d(p,home)<REPAIR_RADIUS&&p.energy>=REPAIR_COST)repair();
  const weight=e=>d(e,p)+(clearShot(p,e)?0:155)-(e.ace&&e.aceRecover>0?235:e.lock?160:e.support?108:0);
  const enemy=foes.slice().sort((a,b)=>weight(a)-weight(b))[0];
  let site=cargo?home:missionObjects.find(taskReady);

  const live=orbit.inBattle,z=live?orbit.boss.view():{},act=z.mode;
  const prompt=live?z.turn*10+z.round:orbit.works.view()?orbit.works.snapshot()[1]:null;
  if(prompt!==null&&prompt!==previous){
   if(policy==='scatter'&&seen%3===0){
    jitter=(Math.imul(jitter,1664525)+1013904223)>>>0;
    miss=seen+1+Math.floor(3*jitter/4294967296)
   }
   seen++;previous=prompt
  }
  const weave=policy==='weave',powered=policy==='moon',gem=policy==='gem',look=powered||weave||policy==='scatter'&&(seen!==miss||z.sosHits)||policy==='mix'&&(seen%3!==1||z.sosHits)||gem||crown||policy==='shoot'||policy==='read'||policy==='drift',warn=policy!=='late';
  if(crown&&!site&&p.energy>=REPAIR_COST&&kills>=N-17&&(!enemy||!enemy.lock&&d(enemy,p)>145)){
   const damaged=targets().filter(b=>b.hp<5).sort((a,b)=>a.hp-b.hp)[0];
   if(damaged&&!docked())site=damaged
  }
  const gate=live&&look&&(act===3||act===5);
  const street=look&&!live&&orbit.works.view();
  const target=weave&&street?.altStar?{...street,...street.altStar}:gem&&street?.express?{...street,...street.express}:street;
  const beamOn=powered&&!target&&!live&&orbit.tether.view();
  const reverse=gate&&(powered||policy==='shoot'||weave&&z.round%2===1&&!z.last)&&z.moon;
  if(target)site=target;
  if(gate)site=reverse||z;
  if(beamOn&&!site&&beamOn.count<3){
   const b=shots.filter(b=>b.team==='enemy'&&!b.alt&&!b.heavy&&b.life>0&&d(p,b)<200).sort((a,b)=>d(a,p)-d(b,p))[0];
   if(b)site={x:b.x+(b.vx||0)*.09,y:b.y+(b.vy||0)*.09}
  }
  const aerial=site?.type==='R'||target?.action==='fly',destroy=site?.type==='D',toBase=site===base||!!secondary&&site===secondary;
  const safe=toBase?Math.min(REPAIR_RADIUS-14,68):gate?15:site?.type==='S'||target?21:31;
  const obj=site||enemy,fight=!site||destroy;
  const beam=foes.some(e=>e.lock&&e.lock.at-time<=.42&&['X','L'].includes(e.special)&&inBeam(e,p));
  const warning=live?orbit.boss.danger(p):orbit.works.danger(p);
  const evade=!reverse&&(beam||warn&&warning<.48||strike&&strike.at-time<=.42&&d(p,strike)<STRIKE_RADIUS+p.r*.6);
  const rescue=look&&z.sosHits?{x:z.sosX,y:z.sosY}:null;
  const tap=target?.action==='fire'&&(!gem||target.left<.93);
  const shootAt=reverse?null:rescue?rescue:tap?target:gate&&z.hits&&!reverse?(policy==='shoot'||z.seconds<.78&&d(p,site)>110?z:null):destroy&&clearShot(p,site)?site:enemy;
  if(!p.alt&&p.flightCD<=0&&(aerial&&site&&d(p,site)<(target?186:127)||evade||stuck>1.2))toggle();
  if(p.alt&&!evade&&!aerial&&(target||live||beamOn||p.flight<.74)&&navSafe(p,p.x,p.y))toggle();
  const waitGem=(gem||crown)&&gate&&z.last&&level===85;
  fire=!!shootAt&&!p.alt&&!waitGem&&!(gem&&target?.kind===2)&&!(beamOn&&!destroy&&beamOn.count<3&&!enemy?.lock&&beamOn.left>9&&foes.length<4&&home.hp>2);dragAngle=shootAt?angle(p,shootAt):null;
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
   if(gate&&!reverse&&policy!=='shoot'&&!p.alt&&!z.readyIn&&(!(gem||crown)||!z.sparkIn)&&d(p,site)<51||
      target&&(gem||weave&&target.kind===6&&target.step||['dash','fire'].includes(target.action))&&!!p.alt===(target.action==='fly')&&near<65||
      !p.alt&&warning<.21&&!gate)dash()
  }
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
function trials({levels,seeds,policy,slow,modes,roundtrip,host}){
 sound=musicOn=cloudEnabled=false;
 const record=traceEvent,done=finish;
 let why,events,stamps;
 traceEvent=(type,data)=>{
  events[type]=(events[type]||0)+1;
  if(type==='damage')stamps.push([type,+time.toFixed(2),data?.source||'bullet']);
  if(/^(orbit_|ace_|convoy|cart|waypoint|cargo|escort|heat|fire_|ash_)/.test(type))stamps.push([type,+time.toFixed(2),data?.phase??data?.stage,data?.kind].filter(q=>q!==undefined));
  record(type,data)
 };
 finish=(win,whyText)=>{why=whyText;done(win,whyText)};
 for(const seed of seeds)for(const ai of modes)for(const n of levels){
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  events={};stamps=[];why='';
  level=n;state='play';coopMode=ai;link=host?mock('host'):null;
  if(host){Object.assign(link,{round:1,started:true,connected:true});coopMode=true}
  reset();clearTouch();
  assert(n>=81&&n<=90);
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
     assert.deepEqual(pkt.orbit,JSON.parse(JSON.stringify(orbit.snapshot())))
    }
    // Revalidate live packets of every major transition on a separate test run.
    const a=orbit.snapshot(),b=JSON.parse(JSON.stringify(a));
    b[1]=orbit.mark(n)[1];orbit.read(b);
    assert(orbit.achieved(),'bad orbit frame '+JSON.stringify({n,time,a}));orbit.read(a)
   }
   if(bossStage()){
    if(!entry&&foes.some(e=>e.ace))entry=time;
    else if(entry&&!end&&!foes.some(e=>e.ace))end=time
   }
   bmin=Math.min(bmin,baseMin());hpmin=Math.min(hpmin,p.hp);
   assert(Number.isFinite(p.x+p.y+base.hp+p.hp+time));
  }

  const crown=state==='win'&&baseMin()===5&&events.orbit_medal&&(events.orbit_challenge||events.orbit_diamond);
  if(policy==='crown'&&crown)assert(orbit.honored(n),'missing earned crown '+n);
  if(state==='play')assert.fail('sortie timed out '+JSON.stringify({n,seed,ai,policy,slow,kills,targets:foes.map(e=>[e.x,e.y,e.hp])}));
  if(state==='win'&&orbit.tether.earned)assert(orbit.paired(n));
  if(state==='win'){assert.equal(kills,N);assert(objectiveDone())}
  console.log(JSON.stringify({n,seed,ai,policy,slow,time:+time.toFixed(1),kills,N,state,why,
   catches:events.orbit_catch||0,paired:state==='win'&&orbit.tether.earned,shelter:events.orbit_moon||0,crown:!!crown,diamond:events.orbit_diamond||0,hp:p.hp,b:baseMin(),bmin,hpmin,medal:events.orbit_medal||0,mastery:events.orbit_challenge||0,damage:events.damage||0,basehits:events.base_damage||0,heal:events.heal||0,repair:events.repair||0,
   bossAt:+entry.toFixed(2),boss:entry?+((end||time)-entry).toFixed(2):0,tasks:missionObjects.filter(o=>o.done).length,
   dashes:events.dash||0,px:Math.round(p.x),py:Math.round(p.y),stamps,...(state==='play'?{unmet:missionObjects.filter(o=>!o.done),enemies:foes.map(e=>[e.kind,e.x,e.y,e.hp]),base:[base.x,base.y],snapshot:typeof orbit!=='undefined'?orbit.snapshot():null}:{} )}))
 }
}
if(require.main===module){
 const file=process.argv[2]||'campaign.html',src=fs.readFileSync(file,'utf8');
 const levels=(process.argv[3]||'81,82,83,84,85,86,87,88,89,90').split(',').map(Number);
 const seeds=(process.argv[4]||'81,83,85,90').split(',').map(Number);
 const policy=process.argv[5]||'read',slow=+(process.argv[6]||5),modes=process.argv[7]?[process.argv[7]==='ai']:[false,true];
 if(!levels.every(n=>Number.isInteger(n)&&n>=81&&n<=90)||!seeds.every(Number.isInteger)||!['read','plain','late','drift','gem','crown','shoot','mix','scatter','moon','weave','anchor'].includes(policy)||!Number.isInteger(slow)||slow<1||process.argv[7]&&!['solo','ai'].includes(process.argv[7]))throw Error('Check stages, seeds, read|plain|late|drift|gem|crown|shoot|mix|scatter|moon|weave|anchor, interval and optional solo|ai');
 const checks=pilotSource(src)+';('+trials.toString()+')('+JSON.stringify({levels,seeds,policy,slow,modes,roundtrip:process.env.ORBIT_ROUNDTRIP==='1'||process.env.ORBIT_HOST==='1',host:process.env.ORBIT_HOST==='1'})+');';
 const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
 const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"))
  .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
  .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
 new Function('checks','require','process','__dirname',footer)(checks,require,{argv:['node','test',file]},__dirname)
}
