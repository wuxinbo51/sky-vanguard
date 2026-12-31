// node tests/neonFlights270.cjs campaign.html 61,65,70 61,63,65 read 5 [solo|ai]
// Flight sweep. Only the normal input actions are applied. No HP/goal changes.
// read seeks counter opportunities. plain defends normally. late ignores chapter cues.
// crown also returns to repair late in the sortie, using the game's normal energy and radius.
// gem seeks riskier alternate routes for the optional distinctions.
// rail chases a gold star or attempts an overtake / return arc.
// mix skips one in three prompts including an occasional round of the boss.
// shoot handles the tower and skips the last dash.
// drift keeps the same strategy but varies aim by up to 9 degrees and direction by up to 6.
// It is a reproducible input perturbation only. It is not player data.
const fs=require('node:fs'),path=require('node:path');
function autopilot(policy='read'){
 let last,stuck=0,when=0,nextPlan=0,route=[],prior,seen=0,previous=-1;
 return function think(){
  if(p.hp<=0)return;
  if(p.energy>=4&&p.hp<=2)healPlane('test');
  const home=nearBase(p);
  const crown=policy==='crown';
  if(home.hp<=(crown?4:3)&&d(p,home)<REPAIR_RADIUS&&p.energy>=REPAIR_COST)repair();
  const weight=e=>d(e,p)+(clearShot(p,e)?0:155)-(e.ace&&e.aceRecover>0?235:e.lock?160:e.support?108:0);
  const enemy=foes.slice().sort((a,b)=>weight(a)-weight(b))[0];
  let site=cargo?home:missionObjects.find(taskReady);

  const live=neon.inBattle,z=live?neon.boss.view():{},act=z.mode;
  const prompt=live?z.turn*10+z.round:neon.streets.view()?neon.streets.snapshot()[1]:null;
  if(prompt!==null&&prompt!==previous){seen++;previous=prompt}
  const racing=policy==='rail',gem=policy==='gem',look=racing||policy==='mix'&&(seen%3!==1||z.sosHits)||gem||crown||policy==='shoot'||policy==='read'||policy==='drift',warn=policy!=='late';
  if(crown&&!site&&p.energy>=REPAIR_COST&&kills>=N-17&&(!enemy||!enemy.lock&&d(enemy,p)>145)){
   const damaged=targets().filter(b=>b.hp<5).sort((a,b)=>a.hp-b.hp)[0];
   if(damaged&&!docked())site=damaged
  }
  const gate=live&&act>=3&&act<=5,tower=live&&(act===6||act===7||act===9);
  const street=look&&!live&&neon.streets.view();
  const target=gem&&street?.express?{...street,...street.express}:street;
  const chase=look&&act===9&&z.live&&policy!=='shoot';
  const rail=racing&&!target&&!live&&neon.chain.view(),pass=racing&&z.sprint===1;
  if(rail)site=rail.t<.33?{x:rail.mx,y:rail.my}:rail;
  if(target)site=target;
  if(look&&(gate||tower))site=chase?{x:z.pulseX,y:z.pulseY}:z;
  if(pass)site={x:z.passX,y:z.passY};
  const aerial=site?.type==='R'||target?.action==='fly',destroy=site?.type==='D',toBase=site===base||!!secondary&&site===secondary;
  const safe=toBase?Math.min(REPAIR_RADIUS-14,68):site===z||chase||rail||pass?15:site?.type==='S'||target?21:31;
  const obj=site||enemy,fight=!site||destroy;
  const beam=foes.some(e=>e.lock&&e.lock.at-time<=.42&&['X','L'].includes(e.special)&&inBeam(e,p));
  const warning=live?neon.boss.danger(p):neon.streets.danger(p);
  const evade=beam||warn&&warning<.48||strike&&strike.at-time<=.42&&d(p,strike)<STRIKE_RADIUS+p.r*.6;
  const rescue=look&&z.sosHits?{x:z.sosX,y:z.sosY}:null;
  const tap=target?.action==='fire'&&(!gem||target.left<.93);
  const shootAt=rescue?rescue:tap?target:look&&z.hits?z:destroy&&clearShot(p,site)?site:enemy;
  if(!p.alt&&p.flightCD<=0&&(aerial&&d(p,site)<(target?186:127)||evade||stuck>1.2))toggle();
  if(p.alt&&!evade&&!aerial&&(target||live||rail||p.flight<.74)&&navSafe(p,p.x,p.y))toggle();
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

  if(site===z||chase||target||rail||pass){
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
   if(rail&&!rail.readyIn&&rail.t>=.37&&!p.alt&&d(p,rail)<55||
      pass&&z.passReady<=0&&!p.alt&&d(p,site)<64||
      chase&&(!racing||z.reverse)&&!p.alt&&z.charged&&d(p,site)<55||
      look&&z.hits&&!p.alt&&!z.readyIn&&d(p,z)<53||
      target&&(gem||['dash','fire'].includes(target.action))&&!!p.alt===(target.action==='fly')&&near<65||
      !p.alt&&warning<.21&&!(racing&&chase))dash()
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
function trials({levels,seeds,policy,slow,modes,roundtrip}){
 sound=musicOn=cloudEnabled=false;
 const record=traceEvent,done=finish;
 let why,events,stamps;
 traceEvent=(type,data)=>{
  events[type]=(events[type]||0)+1;
  if(type==='damage')stamps.push([type,+time.toFixed(2),data?.source||'bullet']);
  if(/^(neon_|ace_|convoy|cart|waypoint|cargo|escort|heat|fire_|ash_)/.test(type))stamps.push([type,+time.toFixed(2),data?.phase??data?.stage,data?.kind].filter(q=>q!==undefined));
  record(type,data)
 };
 finish=(win,whyText)=>{why=whyText;done(win,whyText)};
 for(const seed of seeds)for(const ai of modes)for(const n of levels){
  let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  events={};stamps=[];why='';
  level=n;state='play';coopMode=ai;link=null;reset();clearTouch();
  assert(n>=61&&n<=70);
  let entry=0,end=0,bmin=baseMin(),hpmin=p.hp;
  const think=autopilot(policy);
  for(let i=0;i<12600&&state==='play';i++){
   if(i%slow===0)think();
   step(1/30,false);
   if(roundtrip){
    // Revalidate live packets of every major transition on a separate test run.
    const a=neon.snapshot(),b=JSON.parse(JSON.stringify(a));
    b[1]=neon.mark(n)[1];neon.read(b);
    assert(neon.achieved(),'bad neon frame '+JSON.stringify({n,time,a}));neon.read(a)
   }
   if(bossStage()){
    if(!entry&&foes.some(e=>e.ace))entry=time;
    else if(entry&&!end&&!foes.some(e=>e.ace))end=time
   }
   bmin=Math.min(bmin,baseMin());hpmin=Math.min(hpmin,p.hp);
   assert(Number.isFinite(p.x+p.y+base.hp+p.hp+time));
  }

  const crown=state==='win'&&baseMin()===5&&events.neon_medal&&(events.neon_challenge||events.neon_diamond);
  if(policy==='crown'&&crown)assert(neon.honored(n),'missing earned crown '+n);
  assert.notEqual(state,'play','sortie timed out '+JSON.stringify({n,seed,ai,policy,slow,kills,targets:foes.map(e=>[e.x,e.y,e.hp])}));
  if(state==='win'){assert.equal(kills,N);assert(objectiveDone())}
  console.log(JSON.stringify({n,seed,ai,policy,slow,time:+time.toFixed(1),kills,N,state,why,
   rings:events.neon_rail||0,passes:events.neon_pass||0,reverse:events.neon_reverse||0,crown:!!crown,diamond:events.neon_diamond||0,hp:p.hp,b:baseMin(),bmin,hpmin,medal:events.neon_medal||0,mastery:events.neon_challenge||0,damage:events.damage||0,basehits:events.base_damage||0,heal:events.heal||0,repair:events.repair||0,
   bossAt:+entry.toFixed(2),boss:entry?+((end||time)-entry).toFixed(2):0,tasks:missionObjects.filter(o=>o.done).length,
   dashes:events.dash||0,px:Math.round(p.x),py:Math.round(p.y),stamps,...(state==='play'?{unmet:missionObjects.filter(o=>!o.done),enemies:foes.map(e=>[e.kind,e.x,e.y,e.hp]),base:[base.x,base.y],snapshot:typeof neon!=='undefined'?neon.snapshot():null}:{} )}))
 }
}
if(require.main===module){
 const file=process.argv[2]||'campaign.html',src=fs.readFileSync(file,'utf8');
 const levels=(process.argv[3]||'61,62,63,64,65,66,67,68,69,70').split(',').map(Number);
 const seeds=(process.argv[4]||'61,63,65,70').split(',').map(Number);
 const policy=process.argv[5]||'read',slow=+(process.argv[6]||5),modes=process.argv[7]?[process.argv[7]==='ai']:[false,true];
 if(!levels.every(n=>Number.isInteger(n)&&n>=61&&n<=70)||!seeds.every(Number.isInteger)||!['read','plain','late','drift','gem','crown','shoot','mix','rail'].includes(policy)||!Number.isInteger(slow)||slow<1||process.argv[7]&&!['solo','ai'].includes(process.argv[7]))throw Error('Check stages, seeds, read|plain|late|drift|gem|crown|shoot|mix|rail, interval and optional solo|ai');
 const checks=pilotSource(src)+';('+trials.toString()+')('+JSON.stringify({levels,seeds,policy,slow,modes,roundtrip:process.env.NEON_ROUNDTRIP==='1'})+');';
 const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
 const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"))
  .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
  .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
 new Function('checks','require','process','__dirname',footer)(checks,require,{argv:['node','test',file]},__dirname)
}
