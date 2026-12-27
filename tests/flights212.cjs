// Deterministic, no network, no damage injection. Use the steering routines from the release tests.
// node tests/flights212.cjs campaign.html 7,8,12,13,14,15,16,17,18,19,20 61,63,65,70 chase 10
const fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,n+'.cjs'),'utf8');
const chapter=read('chapter150'),file=process.argv[2]||'campaign.html',source=fs.readFileSync(file,'utf8');
// chase reproduces the prior release. read anticipates visible cues. dry
// skips manual plane heals. rest / rest-read only heal during wave breaks.
// loose rounds aim to 30 degrees with short gaps in fire. skip ignores the gate.
const nav=source.slice(source.indexOf('function routeToFire('),source.indexOf('function steerEnemy('))
 .replace('function routeToFire(e,target)','function headTo(e,target,rad)')
 .replace(/if\(dist>=\(isBase\(target\).*?\{end=i;break\}/,'if(dist<=rad){end=i;break}');
function commands(n){
 const s=read(n),start=s.indexOf('function battle(n,ai,seed)'),a=s.indexOf('if(i%4===0){',start),b=s.indexOf('step(1/30,false);',a);
 if(a<0||b<0)throw Error('Missing steering '+n);
 return s.slice(a+12,b).trim().slice(0,-1).replaceAll('if(p.energy>=4&&p.hp<=2)',"if(policy!=='dry'&&(!policy.startsWith('rest')||waveWait>0)&&p.energy>=4&&p.hp<=2)").replace("if(gate?.mode==='idle'", "if(policy!=='skip'&&gate?.mode==='idle'")
}
const opt={levels:process.argv[3]?process.argv[3].split(',').map(Number):Array.from({length:20},(_,i)=>i+1),seeds:(process.argv[4]||'61,63,65,70').split(',').map(Number),policy:process.argv[5]||'chase',slow:+(process.argv[6]||10),modes:process.argv[7]?[process.argv[7]==='ai']:[false,true]};
if(!Number.isInteger(opt.slow)||opt.slow<1||!opt.levels.every(n=>Number.isInteger(n)&&n>=1&&n<=20)||!opt.seeds.every(Number.isInteger))throw Error('Check stage, seed and decision interval');
if(!['chase','read','dry','rest','rest-read','loose','skip','plain'].includes(opt.policy))throw Error('Unknown policy');
const checks='sound=musicOn=cloudEnabled=false;const {levels,seeds,policy,slow,modes}='+JSON.stringify(opt)+';'+nav+String.raw`
const oldtrace=traceEvent;let events={};traceEvent=(type,data)=>{events[type]=(events[type]||0)+1;oldtrace(type,data)};
let why='';const oldfinish=finish;finish=(win,reason)=>{why=reason;oldfinish(win,reason)};
function battle(n,ai,seed){
 let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 level=n;state='play';coopMode=ai;link=null;reset();clearTouch();
 let nav=[],goal,until=0,done=0,at=0,firstBoss,firstGuard,scout=0,seen=new Set(),ram=new Set();
 let target,route=[],planAt=0,entry=0,bossHits=0,hpmin=p.hp,bmin=baseMin(),hits=0,dual=0,danger=0,red=0;
 why='';events={};const front=false,active=policy==='read'||policy==='rest-read',bait=active;
 const steer=o=>{const a=angle(p,o);joy=[Math.cos(a),Math.sin(a)]};
 for(let i=0;i<9000&&state==='play';i++){
   if(i%slow===0){
    if(n<=5){`+commands('fiveFlights180')+`}else if(n<=10){`+commands('flights185')+`}else{`+commands('jade190')+`}
    if(active){
     const j=jade.run,a=j?.ship,q=a?.alarm;
     if(q&&Math.abs(base.x+a.parts[q.index].dx-q.x)<64&&a.course!==q.side)steer({x:468+q.side*(n===20?217:171),y:239});
     const hot=j?.hot.some(r=>d(r,p)<99&&time>=r.start-.4&&time<r.end);
     const locked=foes.some(e=>e.lock&&e.lock.at-time<.40&&['X','L'].includes(e.special)&&inBeam(e,p));
     const z=city.pulse,ring=z&&z.at-time+d(p,z)/z.speed<.5;
     const marked=city.batteryLock?.gun||foes.find(e=>e.lock&&e.special==='M');
     if(marked?.hp>0&&clearShot(p,marked)&&!p.alt){dragAngle=angle(p,marked);fire=true}
     const zone=ring||strike&&strike.at-time<.45&&d(p,strike)<STRIKE_RADIUS+p.r*.6;
     if((hot||locked||zone)&&!p.alt&&p.flightCD<=0)toggle();
     else if(p.alt&&!hot&&!locked&&!zone&&n>10)toggle();
     const close=foes.find(e=>e.aim>0&&!e.aimPlayer&&clearShot(p,e)&&d(p,e)<290);
     if(close&&!marked&&!p.alt){dragAngle=angle(p,close);fire=true}
    }
    if(policy==='plain'&&n>=11){
     const nearest=foes.slice().sort((a,b)=>d(a,p)-d(b,p))[0];
     if(nearest&&clearShot(p,nearest))dragAngle=angle(p,nearest);
    }
    if((policy==='loose'||policy==='plain')&&dragAngle!=null){
     dragAngle=Math.round(dragAngle/(Math.PI/6))*Math.PI/6;
     if((Math.floor(time*2)+seed)%11===0)fire=false
    }
   }
   const old=p.hp;step(1/30,false);
   if(old>p.hp){hits+=old-p.hp;if(entry)bossHits+=old-p.hp}
   if(!entry&&foes.some(e=>e.ace))entry=time;
   hpmin=Math.min(hpmin,p.hp);bmin=Math.min(bmin,baseMin());
   if(p.hp<=1)red++;if(foes.length>=2)dual++;if(foes.length>=3)danger++;
   if(n>5&&n<11&&!done&&objectiveDone()){done=+time.toFixed(1);at=kills}
 }
 assert(Number.isFinite(p.hp+p.x+time+base.hp));assert(state==='lost'||state==='win','stalled '+n+' '+seed+' '+kills);
 if(state==='win')assert.equal(kills,N);
 const stats=jade.run?.stats||{};
 console.log(JSON.stringify({n,ai,seed,slow,policy,state,why,t:+time.toFixed(1),kills,N,hp:p.hp,b:baseMin(),hits,basehits:events.base_damage||0,hpmin,bmin,red:+(red/30).toFixed(1),dual:+(dual/30).toFixed(1),danger:+(danger/30).toFixed(1),done,at,boss:entry?+(time-entry).toFixed(1):0,bossHits,heal:events.heal||0,repairs:events.repair||0,shots:events.enemy_shot||0,energy:p.energy,allykills:events.ally_kill||0,feat:city.feat,evade:stats.evade||0,salvo:stats.salvo||0,stats,events}));
}
for(const seed of seeds)for(const ai of modes)for(const n of levels)battle(n,ai,seed);
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"))
 .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
 .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
new Function('checks','require','process','__dirname',footer)(checks,require,{argv:['node','test',file]},__dirname);
