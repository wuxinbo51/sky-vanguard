// node tests/flights185.cjs campaign.html 6,7,8,9,10 8 [front|bait|active]
// Use the game's normal controls with exact positions. No injected damage,
// objective completions or health. "front" deliberately follows the train nose.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const file=process.argv[2]||path.join(__dirname,'../campaign.html');
const source=fs.readFileSync(file,'utf8');
// Reuse the game's navigation grid for steering toward actual objective sites.
const nav=source.slice(source.indexOf('function routeToFire('),source.indexOf('function steerEnemy('))
 .replace('function routeToFire(e,target)','function headTo(e,target,rad)')
 .replace(/if\(dist>=\(isBase\(target\).*?\{end=i;break\}/,'if(dist<=rad){end=i;break}');
const options={stages:(process.argv[3]||'6,7,8,9,10').split(',').map(Number),rounds:Number(process.argv[4]||8),bait:process.argv[5]==='bait',front:process.argv[5]==='front',active:process.argv[5]==='active'};
const checks='sound=musicOn=cloudEnabled=false;const {stages,rounds,front,bait,active}='+JSON.stringify(options)+';'+nav+String.raw`
function battle(n,ai,seed){
 let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 level=n;state='play';coopMode=ai;link=null;reset();clearTouch();
 const trace=traceEvent,events=[];
 traceEvent=(type,data)=>{
  if(['tower_lock','line_cut','tower_pair','tower_volley','relay_start','relay_pass','relay_finish','relay_bolt','relay_miss','enemy_shot','ace_phase','ace_down','guard_end','guard_launch','core_exposed','ace_burst','capacitor_break','wave_lock','wave_surf','echo_wave','ram_lock','ram_crash','cargo_chain','gold_delivery','rail_boost','siege_bait','strike_warn','beacon_capture','cargo_deliver','escort_arrive','generator_destroy','damage','base_damage','rival_down','apex','tower_save','tower_jam','convoy_clear','storm_practice','practice_clear','gate_shift','relay_gate'].includes(type))events.push([type,+time.toFixed(3),kills]);
  trace(type,data)
 };
 let nav=[],goal,until=0,done=0,at=0;
 let target,route=[],planAt=0;
 for(let i=0;i<7200&&state==='play';i++){
  if(i%4===0){
   const threats=city.screen?.units||foes;
   const pick=q=>d(q,p)+(clearShot(p,q)?0:170)+(q.ace&&q.aceRecover>0?-250:q.lock?-130:0);
   const q=threats.slice().sort((a,b)=>pick(a)-pick(b))[0];
   const core=n===9&&missionObjects.find(taskReady);
   const obj=core&&(!bait||!q||d(q,p)>180)?(bait?null:core):q;
   fire=!!obj&&!p.alt;
   dragAngle=obj?angle(p,obj):null;
   if(p.energy>=4&&p.hp<=2)healPlane('test');
   if(targets().some(b=>b.hp<=3&&d(p,b)<REPAIR_RADIUS)&&p.energy>=REPAIR_COST)repair();
   joy=[0,0];
   let dest=null;
   if(obj){
    if(target!==obj||planAt<time){route=routeToFire(p,obj);target=obj;planAt=time+.44}
    while(route.length&&d(route[0],p)<8)route.shift();
    if(!clearShot(p,obj)||d(p,obj)>183)dest=route[0]||obj;
    if(d(obj,p)<72)dest={x:p.x*2-obj.x,y:p.y*2-obj.y}
   }else if(d(p,base)>158)dest={x:base.x-50,y:base.y-32};
   if(dest)joy=[Math.cos(angle(p,dest))*.92,Math.sin(angle(p,dest))*.92];
   let task=null,rad=29;
   if(n===6||n===10)task=missionObjects.find(taskReady);
   if(n===7&&!objectiveDone()){
    task=missionObjects.find(v=>taskReady(v)&&v!==cargo&&!(city.tow&(1<<v.i)));
    if(!task&&cargo){task=base;rad=REPAIR_RADIUS-22}
   }
   if(active&&n===6&&!task){
    const raid=foes.find(e=>e.jamAt>time);
    if(raid){
     const o=missionObjects[raid.tower];task={x:(o.x+raid.x)*.5,y:(o.y+raid.y)*.5};rad=10;
     if(!p.dash&&d(p,task)<85&&Math.abs(angleDelta(p.dir,angle(p,task)))<.48)dash()
    }
   }
   if(active&&n===7&&city.relay){
    task=relayTargets().sort((a,b)=>d(a,p)-d(b,p))[0];rad=14;
    if(task&&d(p,task)>88&&d(p,task)<177&&!p.dash&&Math.abs(angleDelta(p.dir,angle(p,task)))<.3)dash()
   }
   if(n===8&&!objectiveDone()){
    const stop=typeof railStop==='function'?railStop():kills<10?303:kills<20?199:kills<30?127:72;
    if(base.y>stop){
     if(front){task=base;rad=REPAIR_RADIUS-22}
     else{task={x:base.x+(p.x<=base.x?-58:58),y:base.y};rad=20}
    }
    if((front||Math.abs(p.x-base.x)>41)&&d(p,base)<REPAIR_RADIUS-3&&p.dash<=0&&(base.y>stop||foes.length))dash()
   }
   if(n===9&&core&&bait){
    task=core;
    if(strike&&strike.at-time<.31&&d(p,strike)<77&&!p.alt&&!p.flightCD)toggle();
    if(p.alt&&!strike)toggle()
   }
   if(task){
    if(goal!==task||time>until){nav=headTo(p,task,rad-7);goal=task;until=time+.5}
    while(nav.length&&d(nav[0],p)<11)nav.shift();
    if(d(p,task)<rad)joy=[0,0];
    else{const a=angle(p,nav[0]||task);joy=[Math.cos(a)*.92,Math.sin(a)*.92]}
   }
   if(n===10){
    const e=foes.find(v=>v.ace);
    if(e?.surgeAt&&!p.alt&&!protectedAt(p)){
     const eta=e.surgeAt-time+d(e,p)/e.surgeSpeed;
     if(eta<.185&&eta>-.025){if(!p.dash)dash();else if(!p.flightCD)toggle()}
    }
    if(e?.runAt&&e.runAt-time<.19&&e.runAt>time&&!p.alt&&!p.flightCD)toggle()
   }
  }
  step(1/30,false);
  if(!done&&objectiveDone()){done=+time.toFixed(1);at=kills}
 }
 traceEvent=trace;
 const first=t=>events.find(e=>e[0]===t)?.[1]||0;
 const entry=first('ace_phase'),boss=first('ace_down')-entry;
 console.log(JSON.stringify({n,ai,seed,state,t:+time.toFixed(1),kills,score,hp:p.hp,b:baseMin(),done,at,entry,boss:+boss.toFixed(2),events}));
}
for(const seed of [18,182,36,54,72,90,108,126].slice(0,rounds))for(const ai of [false,true])for(const n of stages)battle(n,ai,seed);
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
