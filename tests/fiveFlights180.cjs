// node tests/fiveFlights180.cjs [campaign.html|mobile-offline/index.html]
// Append "iron" to isolate level 5 over eight seeds, with exact boss event times.
// A repeatable, aim-assisted simulation. The pilot has precise enemy positions,
// chooses an angle and drives the normal controls. Never edits HP or kills.
// Columns: seed, level, mode, result, seconds, kills, HP, lowest base, challenge,
// time of boss entry, scouts seen, boss charges observed, time of shield phase.
const fs=require('fs'),chapter=fs.readFileSync(__dirname+'/chapter150.cjs','utf8');
const checks='sound=musicOn=cloudEnabled=false;const ironSeries='+(process.argv[3]==='iron')+';'+chapter.slice(chapter.indexOf('function loadCity('),chapter.indexOf('for(let n=1;n<=10;n++){'))+String.raw`
function battle(n,ai,seed){
 let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 level=n;state='play';coopMode=ai;link=null;reset();clearTouch();
 const trace=traceEvent,events=[];
 if(ironSeries)traceEvent=(type,data)=>{
  if(['ace_phase','ace_down','guard_end','ram_lock','return_ram','ace_burst','iron_bank','ram_crash'].includes(type))events.push([type,time]);
  trace(type,data)
 };
 let target,route=[],firstBoss,firstGuard,scout=0,planAt=0,seen=new Set(),ram=new Set();
 for(let i=0;i<7200&&state==='play';i++){
  if(i%4===0){
   const threats=city.screen?.units||foes;
   const pick=q=>d(q,p)+(clearShot(p,q)?0:170)+(q.ace&&q.aceRecover>0?-250:q.lock?-130:0);
   const q=threats.slice().sort((a,b)=>pick(a)-pick(b))[0];
   const gem=prism(),grab=gem&&clearShot(p,gem)&&(!q||d(q,p)>114);
   const obj=grab?gem:q;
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
    if(d(obj,p)<72&&!grab)dest={x:p.x*2-obj.x,y:p.y*2-obj.y}
   }else if(d(p,base)>158)dest={x:base.x-50,y:base.y-32};
   if(dest)joy=[Math.cos(angle(p,dest))*.92,Math.sin(angle(p,dest))*.92];
   if(n===3&&i<85){
    if(!i)toggle();
    joy=i<20?[0,-1]:[.69,.06];
   }
   if(n===5){
    const boss=foes.find(e=>e.ace);
    if(boss&&!firstBoss)firstBoss=time;
    if(city.screen&&!firstGuard)firstGuard=time;
    for(const e of foes)if(e.runAt){
     if(!e.ace&&!seen.has(e)){seen.add(e);scout++}
     if(e.ace)ram.add(e.runAt);
     const cross=(p.y-e.y)*Math.cos(e.dir)-(p.x-e.x)*Math.sin(e.dir);
     const reach=(p.x-e.x)*Math.cos(e.dir)+(p.y-e.y)*Math.sin(e.dir);
     if(Math.abs(cross)<57&&reach>0&&reach<e.left+32){
      const dir=e.dir+(cross>=0?1:-1)*Math.PI/2;
      joy=[Math.cos(dir),Math.sin(dir)];
      if(e.runAt-time<.17&&p.flightCD===0&&!p.alt)toggle()
     }
    }
   }
  }
  step(1/30,false);
 }
 assert.equal(state,'win');assert.equal(kills,N);
 if(n===5&&TRACE_VERSION.startsWith('0.18.'))assert(firstBoss&&firstGuard&&scout===2&&ram.size>=1);
 if(ironSeries){
  traceEvent=trace;
  const types=events.map(x=>x[0]),guard=types.indexOf('guard_end'),down=types.indexOf('ace_down');
  assert.equal(types[0],'ace_phase');assert(guard>0&&down>guard);
  const post=types.slice(guard+1);
  console.log(JSON.stringify({seed,ai,win:state==='win',entry:events[0][1],seconds:events[down][1]-events[0][1],
   charge:post.includes('ram_lock'),fold:post.includes('return_ram'),cannon:types.includes('ace_burst'),bank:types.includes('iron_bank')}));
  return
 }
 console.log([seed,n,ai?'AI':'solo',state,time.toFixed(1),kills,p.hp,baseMin(),city.feat,firstBoss?.toFixed(1)||'-',scout,ram.size,firstGuard?.toFixed(1)||'-'].join(' '));
}
if(ironSeries){
 for(const seed of [18,182,36,54,72,90,108,126])for(const ai of [false,true])battle(5,ai,seed);
}else for(const seed of [18,182])for(const ai of [false,true])for(let n=1;n<=5;n++)battle(n,ai,seed);
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
