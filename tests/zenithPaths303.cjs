// Local and relayed checks for the optional manoeuvres in 91, 93 and 97.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const w=zenith.works,get=()=>w.view(),copy=o=>JSON.parse(JSON.stringify(o)),events=[],log=traceEvent;
traceEvent=(type,data)=>{if(type==='zenith_echo')events.push(data.kind);log(type,data)};
function launch(n,host=false,i=0){
 level=n;state='play';coopMode=host;link=host?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();time=5;spawnCD=999;events.length=0;
 const o=missionObjects[i];kills=spawned=5*o.opens;
 for(const a of missionObjects.slice(0,i))a.done=true;
 assert(taskReady(o));finishTask(o,p);check();return get()
}
function tick(hz,t=0){
 for(let j=0;j<Math.max(1,Math.ceil(t*hz));j++){time+=1/hz;fieldTick(1/hz)}
}
function place(q,alt=false,dash=false,v=p){Object.assign(v,{x:q.x,y:q.y,alt:+alt,boost:dash?.21:0})}
function shoot(){
 const q=get();assert(q&&q.hits);
 while(get()?.hits)assert(w.intercept({x:q.x+44,y:q.y,r:4,team:'player',life:1},q.x-44,q.y))
}
function check(){
 const s=copy(zenith.snapshot());
 assert(zenith.read(s),'invalid state '+JSON.stringify(s));
 draw();assert.deepEqual(copy(zenith.snapshot()),s)
}
function wire(short){
 const expected=copy(zenith.snapshot()),marker=copy(get());
 const msg=copy(short?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,msg);
 assert(link.started);assert.deepEqual(copy(zenith.snapshot()),expected);
 assert.deepEqual(copy(get()),marker);check()
}
function standWall(hz,host=false,i=0){
 const a=launch(93,host,i);shoot();const b=get();
 place(b,false,true);tick(hz);p.boost=0;tick(hz,.26);assert(events.includes('fall'));
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}
}
function conduct(a,flags={},dy=45){
 const shot={x:a.x,y:a.y-dy,r:4,team:'player',life:1,...flags};
 assert(!w.intercept(shot,a.x,a.y+dy));assert.equal(shot.life,flags.life??1)
}
for(const hz of [30,60,120]){
 for(const blue of [false,true]){
  const gate=launch(91);
  place(blue?gate.express:gate,false,blue);tick(hz);
  const count=zenith.snapshot()[1],gems=zenith.snapshot()[5],kind=blue?'arch_guard':'arch_attack';
  assert.equal(gems,+blue);assert(!get());
  place(blue?gate:gate.express,true,!blue);tick(hz,.31);
  p.alt=0;p.boost=blue?.2:0;tick(hz);assert(!events.includes(kind));
  p.boost=blue?0:.2;tick(hz,.14);assert.equal(events.filter(x=>x===kind).length,1);
  assert.equal(zenith.snapshot()[1],count);assert.equal(zenith.snapshot()[5],gems);
  if(blue)assert(base.shield>4);
  else {assert(spawn(468));Object.assign(foes.at(-1),{y:73,hp:4,shield:0});tick(hz);assert(events.includes('gold_hit'))}
  check()
 }
 const gate=launch(91);place(gate);tick(hz,2.1);place(gate.express,false,true);tick(hz);
 assert(!events.includes('arch_attack'));check();
 for(const i of [0,1]){
  const mid=standWall(hz,false,i);
  for(const flags of [{heavy:true},{life:0},{alt:true}])conduct(mid,flags);
  conduct(mid,{},-45);conduct({x:255,y:240});assert(!events.includes('conduct'));
  conduct(mid);conduct(mid);assert.equal(events.filter(x=>x==='conduct').length,1);
  for(const x of [255,681])assert(w.intercept({x,y:340,team:'enemy',life:1,r:4},x,50));
  assert(spawn(468));const gun=foes.at(-1);
  Object.assign(gun,{x:255,y:73,hp:4,shield:0,special:'M',lock:{x:255,y:380,at:time+.97}});
  tick(hz,.43);assert(!gun.lock&&events.includes('ruin_siege'));
  assert.equal(gun.hp,3);assert(events.includes('pillar_hit'));
  assert(!w.intercept({x:468,y:300,team:'enemy',life:1,r:4},468,50));
  check()
 }
 for(const i of [0,3])for(const mode of ['low','high','dash','outside','cut']){
  const q=launch(97,false,i);place(q,true,true);tick(hz);
  assert(events.includes('wind'));assert.equal(get().hits,1);check();
  const hp=p.hp;
  place({x:468,y:mode==='outside'?337:181},mode==='high',mode==='dash');p.inv=0;
  if(mode==='low')assert(Number.isFinite(w.danger(p)));
  if(mode==='cut')shoot();
  tick(hz,2.18);assert.equal(events.includes('bridge_storm'),mode==='low');
  assert.equal(p.hp,hp-(mode==='low'?1:0));
  if(get())shoot();check()
 }
 const q=launch(97);place(q,true);tick(hz);
 assert(!events.includes('wind'));assert.equal(get().hits,3);shoot();check()
}
console.log('PASS 91 optional returns, 93 both flanks and single discharge, 97 low pursuit and escapes at 30 / 60 / 120 Hz');
for(const short of [false,true]){
 for(const done of [false,true]){
  const gate=launch(91,true);place(gate);tick(60);
  if(done){place(gate.express,false,true,ally);tick(60,.3);assert(events.includes('arch_attack'))}
  wire(short);
  const mid=standWall(60,true);
  if(done){conduct(mid,{remote:true});assert(events.includes('conduct'))}
  wire(short);
  const q=launch(97,true);place(q,true,done,ally);tick(60);
  assert.equal(get().hits,done?1:3);wire(short)
 }
}
console.log('PASS full and compact co-op frames before and after return, discharge and airborne dash');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
