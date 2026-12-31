// Isolated fixtures. tideFlights260.cjs separately drives entire levels by input.
const fs=require('node:fs'),path=require('node:path');
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
function enter(n,mode='solo'){
 level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
 if(link)Object.assign(link,{started:true,connected:true,round:1});
 reset();clearTouch();spawnCD=999
}
const reef=tide.reef,snap=()=>tide.snapshot(),json=o=>JSON.parse(JSON.stringify(o));
const place=(v,o,alt=0)=>Object.assign(v,{x:o.x,y:o.y,alt});
function tick(n=1,hz=60){
 for(let i=0;i<n;i++){time+=1/hz;fieldTick(1/hz)}
}
const point=()=>reef.crossing();
function pair(){
 enter(51);finishTask(missionObjects[0]);finishTask(missionObjects[1]);
 assert.equal(point().kind,1);place(p,point());p.inv=0
}
function retrieve(){
 enter(52);place(p,missionObjects[0]);advanceTasks(.02);assert(cargo);tick();
 assert.equal(point().kind,2);assert.equal(point().x,432)
}
function ambush(){
 base.y=151;reef.spawn({},8,0);tick();assert.equal(point().kind,3);
 base.hp=4;base.shield=0;place(p,{x:base.x+50,y:base.y});p.inv=0
}
function shootKnot(team='player'){
 const a=point();
 return reef.intercept({team,x:a.x+63,y:a.y,r:3,life:1},a.x-65,a.y)
}
for(const hz of [30,60,120]){
 pair();assert(reef.danger(p)>2);tick(3*hz,hz);assert.equal(p.hp,3);assert(!point());
 pair();p.alt=1;tick(3*hz,hz);assert.equal(p.hp,4);
 pair();const e={x:p.x+100,y:p.y,shield:2};foes.push(e);
 p.boost=.2;tick(1,hz);assert(!point()&&!e.shield&&e.frozen>1);assert.equal(snap()[2],1);
 enter(51);reef.spawn({},2,0);assert(point());p.inv=0;tick(2*hz,hz);assert.equal(p.hp,3);
 retrieve();place(p,point());p.boost=.2;tick(1,hz);assert(!point()&&base.shield>=5&&p.twinUntil>time+5);
 place(p,{x:base.x,y:base.y-60});advanceTasks(.02);assert.equal(snap()[2],1);assert.equal(snap()[1],1);
 retrieve();place(p,{x:552,y:277});tick(1,hz);assert(!point());assert.equal(reef.snapshot()[0],2);
 retrieve();place(p,point());p.inv=0;tick(3*hz,hz);assert(!point());assert.equal(p.hp,3);
 enter(59);ambush();draw();assert(!shootKnot('enemy'));assert(shootKnot());assert(shootKnot());assert(point());
 const before=base.y;reef.convoy(.1);assert.equal(base.y,before);assert(shootKnot());
 assert(!point()&&base.shield>=4&&base.hp===5);
 enter(59);ambush();place(p,point());p.boost=.2;tick(1,hz);assert(!point()&&base.hp===5);
 enter(59);ambush();tick(hz*6,hz);assert(!point()&&base.hp===3&&p.hp===3);
 for(const o of missionObjects)o.done=true;
 reef.convoy(.1);assert(base.y<151,'timeout unblocks convoy');
 // At 120 Hz, exactly 3 seconds after a 65 s start can round up.
 for(const extra of [0,1]){
  enter(59);time=65;ambush();tick(3*hz-1+extra,hz);place(p,point());p.boost=.2;
  tick(1,hz);assert(!point());assert.equal(tide.ready(),extra===0)
 }
 enter(59);reef.spawn({},7,0);reef.spawn({},8,0);tick();assert(!point());
 tick(Math.round(5.7*hz),hz);assert.equal(point().kind,3)
}
console.log('PASS 30/60/120 Hz discharge, flight, dash counter, rescue routes, strike, snag queue and convoy recovery');
for(const wire of [false,true])for(const n of [51,52,59]){
 enter(n,'host');time=8;
 if(n===59){ambush();shootKnot()}
 else if(n===52){place(ally,missionObjects[0]);advanceTasks(.02);tick()}
 else reef.spawn({},2,0);
 assert(point());const expected=json(snap()),packet=json(wire?compactFrame(link,linkSnapshot()):linkSnapshot());
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);assert(link.started);
 assert.deepEqual(json(snap()),expected);draw();assert.deepEqual(json(snap()),expected);
 for(const [index,bad] of [[23,4],[24,W+1],[25,H+1],[27,0],[28,5],[29,6],[30,2]]){
  const corrupted=json(expected);corrupted[3][index]=bad;tide.read(corrupted);
  assert.deepEqual(json(snap()),expected)
 }
}
console.log('PASS 6 crossing transfers, mutation rejection, read-only paint');
`;
new Function('checks','require','process','__dirname',chapter.slice(chapter.indexOf("const fs=require('fs')")))(checks,require,process,__dirname);
