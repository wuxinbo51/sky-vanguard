// Optional routes, visual counters and transfers, separate from normal input sweeps.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const w=zenith.works,copy=o=>JSON.parse(JSON.stringify(o)),get=()=>w.view();
const marks=[],log=traceEvent;
traceEvent=(kind,data)=>{if(kind==='zenith_echo')marks.push(data.kind);log(kind,data)};
function enter(n,host=false){
 level=n;state='play';coopMode=host;link=host?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999;marks.length=0
}
function start(i){
 const o=missionObjects[i];
 kills=spawned=o.opens*5;
 for(const a of missionObjects.slice(0,i))a.done=true;
 assert(taskReady(o));finishTask(o,p);assert(get()&&get().slot===i);
 check()
}
function check(){
 const s=copy(zenith.snapshot());
 assert(zenith.read(s));
 draw();assert.deepEqual(copy(zenith.snapshot()),s);
 const q=get();
 if(q)for(const o of [q,q.express,q.preview,q.next,q.mirror].filter(Boolean)){
  assert(navSafe(p,o.x,o.y)&&!thumbZone(o,20),'clipped '+level+' '+JSON.stringify(q))
 }
}
function stepIn(hz,fast=false,boost=fast,who=p){
 const q=get(),a=fast?q.express:q;
 assert(a,'missing option '+level+' '+JSON.stringify(q));
 Object.assign(who,{x:a.x,y:a.y,alt:+(a.action==='fly'),boost:boost?.22:0});
 time+=1/hz;fieldTick(1/hz);check()
}
function shoot(){
 const q=get();
 assert(q.action==='fire');
 while(get()?.hits)assert(w.intercept({x:q.x+44,y:q.y,r:4,team:'player',life:1},q.x-44,q.y));
 check()
}
function reinforce(){
 assert(!w.alert);
 p.boost=0;assert(spawn(468));const e=foes.at(-1);
 Object.assign(e,{y:79,hp:4,shield:0});
 time+=.8;fieldTick(1/30);check();
 assert.equal(e.hp,3,'one strike at next vanguard '+level+' '+marks);
 time+=.2;fieldTick(1/30);assert.equal(e.hp,3)
}
function wire(short){
 const expected=copy(zenith.snapshot()),marker=copy(get());
 const msg=copy(short?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,msg);
 assert(link.started);assert.deepEqual(copy(zenith.snapshot()),expected);
 assert.deepEqual(copy(get()),marker);check()
}
function shield(begin,end){
 const x=(begin.x+end.x)/2,y=(begin.y+end.y)/2;
 const b={team:'enemy',x,y:y+115,r:4,life:1};
 for(const flags of [{heavy:true},{alt:true},{life:0},{team:'player'}])assert(!w.intercept({...b,...flags},x,y-115));
 assert(!w.intercept({...b,x:100},100,y-115));
 for(let j=0;j<3;j++)assert(w.intercept(b,x,y-115));
 assert(!w.intercept(b,x,y-115),'barrier consumed');
 check()
}
for(const hz of [30,60,120]){
 enter(91);start(0);stepIn(hz,true);
 start(1);stepIn(hz);assert(marks.includes('switch'));reinforce();
 enter(91);start(0);stepIn(hz);start(1);stepIn(hz,true);
 assert(base.shield>=3.89&&marks.includes('switch'));
 for(const dive of [false,true]){
  enter(92);start(0);stepIn(hz);assert(!get().express);stepIn(hz,false,true);
  assert.equal(zenith.snapshot()[5],0);
  for(const i of [2,3]){
   start(i);assert(get().preview);stepIn(hz);assert(get().express);
   stepIn(hz,dive);assert(marks.includes(dive?'dive':'escort'));assert.equal(zenith.snapshot()[5],dive?i-1:0)
  }
  if(dive)reinforce();else assert(base.shield>=3.84)
 }
 enter(93);start(1);const column=get();shoot();const other=get();stepIn(hz,false,true);
 assert(marks.includes('fall'));shield(column,other);
 enter(93);start(1);shoot();stepIn(hz,false,true);
 assert(spawn(468));
 const gun=foes.at(-1);
 Object.assign(gun,{special:'M',lock:{x:468,y:383,at:time+1.34}});
 time+=.1;fieldTick(.1);assert(!gun.lock&&marks.includes('ruin_siege'));
 gun.lock={x:468,y:383,at:time+1.34};time+=.1;fieldTick(.1);assert(gun.lock);
 enter(93);start(1);stepIn(hz,false,true);stepIn(hz,false,true);assert(marks.includes('smash'));reinforce();
 for(const fold of [false,true]){
  enter(96);start(2);stepIn(hz,false,true);assert(get().left<1.7);stepIn(hz,false,true);
  assert(get().left<1.5);stepIn(hz,false,true);assert(marks.includes('tempo'));
  start(3);stepIn(hz,false,true);const q=get();
  assert(q.express&&q.left>2.3);const forward=q.next;
  stepIn(hz,fold,true);
  assert.equal(get().folded,fold);
  if(fold){assert(d(get(),forward)>158&&marks.includes('reprise'))}else assert(d(get(),forward)<.01);
  stepIn(hz,false,true);assert.equal(marks.includes('chord'),fold);
  if(fold)reinforce()
 }
 enter(97);start(0);const from=missionObjects[0];stepIn(hz);const lock=get();shoot();
 shield(from,lock);assert(marks.includes('bridge_block'));
 enter(97);start(2);stepIn(hz);stepIn(hz,false,true);assert(marks.includes('ram'));reinforce();
 for(const remote of [false,true]){
  enter(98,true);const v=remote?ally:p;start(0);stepIn(hz,false,false,v);assert(get().mirror);
  const m=get().mirror;
  const a=angle(m,get()),b={x:m.x+15*Math.cos(a),y:m.y+15*Math.sin(a),r:4,life:1,team:'player',remote};
  assert(!w.intercept(b,m.x,m.y));time+=.21;
  for(const flags of [{alt:true},{heavy:true},{life:0}])assert(!w.intercept({...b,...flags},m.x,m.y));
  assert(!w.intercept({...b,x:2*m.x-b.x,y:2*m.y-b.y},m.x,m.y));
  assert(!w.intercept({...b,x:m.x,y:m.y},m.x,m.y));
  v.x=m.x-48;assert(!w.intercept(b,m.x,m.y));v.x=m.x;
  assert(w.intercept(b,m.x,m.y));assert.equal(get().hits,1);
  assert(w.intercept(b,m.x,m.y));assert(!w.alert&&marks.includes('capture'));check();
  assert.equal(zenith.snapshot()[5],0)
 }
 for(const all of [false,true]){
  enter(99);
  if(all)for(let i=0;i<4;i++){
   start(i);while(get())stepIn(hz,false,true)
  }
  start(4);assert.equal(get().verses,all?4:0);
  stepIn(hz);assert.equal(get().left>2.8,all);
  stepIn(hz,false,true);assert.equal(marks.includes('blade'),all);
  assert.equal(marks.includes('resonance'),all);if(all)reinforce()
 }
}
console.log('PASS seven trial variants, safe and charged routes, 30 / 60 / 120 Hz, three-shot barriers, mirror owner and echo charges');
for(const short of [false,true]){
 for(const n of [91,92,93,96,97,98,99]){
  enter(n,true);start(n===99?4:3);
  if(n===96){stepIn(60,false,true);stepIn(60,true)}
  else if(n===98)stepIn(60);
  else while(get())stepIn(60,!!get().express,true);
  wire(short)
 }
}
console.log('PASS full and compact transfer of chosen route, charge and remaining effects');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
