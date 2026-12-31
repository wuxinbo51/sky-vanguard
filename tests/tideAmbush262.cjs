// Secondary attackers, stationary target/escort, deadlines, authority and guard rails.
// The flight and browser tests exercise the complete event sequence separately.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const copy=a=>JSON.parse(JSON.stringify(a)),a=tide.ambush;
const levels=[51,52,53,54,56,57,58,59];
function enter(n,online=false){
 clearDebrief();state='play';level=n;coopMode=online;link=online?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999;time=12;
 assert.equal(a.point(),null);assert(a.valid(a.snapshot()));
}
function arm(){
 if(level===51)traceEvent('tide_discharge');
 else if(level===52)traceEvent('tide_hot_shell');
 else if(level===53)traceEvent('wave_clear',{wave:3});
 else if(level===54){
  finishTask(missionObjects[0]);assert(!a.live);
  for(let i=0;i<126;i++){time+=1/60;fieldTick(1/60)}
 }
 else if(level===56)traceEvent('wave_clear',{wave:4});
 else if(level===57)a.onSpawn(4,0);
 else if(level===58)a.onSpawn(0,0);
 else if(level===59)traceEvent('tide_wall');
 assert(a.point()&&a.live&&a.valid(a.snapshot()),'missing '+level);assert(a.hint().includes('秒'));
 assert.equal(a.point().count,level===57?3:2)
}
function shot(team){
 const q=a.point()||{x:468,y:216};
 return a.intercept({team,life:1,r:3,x:q.x+38,y:q.y},q.x-38,q.y)
}
function waitAttack(hz){
 let left=a.point().count;
 const due=a.snapshot()[4];
 while(time+1/hz<due-1e-7){time+=1/hz;a.tick();assert.equal(a.point().count,left)}
 time=due;a.tick();assert(a.valid(a.snapshot()));
 assert.equal(a.point()?.count||0,left-1)
}
for(const hz of [30,60,120])for(const n of levels){
 enter(n);arm();const hp=a.point().hp;
 assert(!shot('enemy'));assert.equal(a.point().hp,hp);assert(!shot('ally'));
 for(let hit=0;hit<hp;hit++)assert(shot('player'));
 assert(!a.point()&&!shot('player'));
 enter(n);arm();Object.assign(p,{x:a.point().x,y:a.point().y,alt:1,boost:.1});
 a.tick();assert(a.live);p.alt=0;a.tick();assert(!a.live);
 enter(n);arm();
 const counter=({51:'tide_current',52:'tide_gate',53:'tide_sonar',56:'tide_bridge',58:'tide_seal',59:'tide_pilot'})[n];
 if(counter){traceEvent(counter,{kind:1});assert(!a.live)}
 else if(n===54){
  const o=a.point();Object.assign(p,{x:(o.x+base.x)/2,y:(o.y+base.y)/2,alt:0,boost:.2});
  a.tick();assert(!a.live)
 }
 enter(n);arm();base.shield=15;if(secondary)secondary.shield=15;
 while(a.point()){
  const frame=copy(tide.snapshot());draw();assert.deepEqual(copy(tide.snapshot()),frame);
  waitAttack(hz)
 }
 assert.equal(baseMin(),5);
 enter(n);arm();
 const lastDamage=n===51||n===53||n===54||n===56?1:2;
 while(a.point()){
  const o=a.point(),target=o.port?secondary:base;target.shield=0;const before=target.hp;
  waitAttack(hz);assert.equal(target.hp,before-(o.count===1?lastDamage:1),'damage '+n)
 }
}
console.log('PASS eight interception patterns at 30/60/120 Hz, direct shots, dodge, route counters, shield and finite volleys');
for(const n of levels)for(const compact of [false,true]){
 enter(n,true);arm();shot('player');
 const expected=copy(tide.snapshot()),pack=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot());
 a.init();link=mock('guest');link.connected=true;applyLinkSnapshot(link,pack);
 assert.deepEqual(copy(tide.snapshot()),expected);
 for(const [i,v] of [[0,10000],[1,W],[2,NaN],[3,8],[4,0],[6,2],[7,0],[13,2]]){
  const bad=copy(expected);bad[7][i]=v;bad[1]=tide.mark(n)[1];tide.read(bad);
  assert(!tide.achieved());assert.deepEqual(copy(tide.snapshot()),expected)
 }
}
console.log('PASS 16 raw/compact transfers, invalid secondary objective packets rejected without partial progress');
for(const n of [55,60]){
 enter(n);a.onSpawn(1,0);traceEvent('tide_wall');assert(!a.live)
}
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
