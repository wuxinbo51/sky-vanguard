const fs=require('node:fs'),path=require('node:path');
const tests=fs.existsSync(path.join(__dirname,'sand250.cjs'))?__dirname:path.join(__dirname,'sky/tests');
const base=fs.readFileSync(path.join(tests,'sand250.cjs'),'utf8');
const chapter=fs.readFileSync(path.join(tests,'chapter150.cjs'),'utf8');
const code=base.slice(base.indexOf('sound=music'),base.indexOf('function paths()'));
const checks=code+String.raw`
const ev=[],routesEmit=traceEvent;traceEvent=(name,data)=>{ev.push(name);routesEmit(name,data)};
for(const hz of [30,60,120]){
 enter(41);place(p,missionObjects[0]);advanceTasks(.02);assert(cargo);
 Object.assign(p,{x:468,y:264,boost:.2});tick(1,hz);assert(ev.includes('sand_express')&&base.shield>4);
 enter(42);ev.length=0;finishTask(missionObjects[0],p);
 for(let i=0;i<3;i++)shots.push({x:p.x+44,y:p.y,vx:-215,vy:0,life:.45,r:4,team:'enemy',alt:0});
 tick(1,hz);assert(!ev.includes('sand_prism'));p.boost=.22;tick(2,hz);
 assert.equal(shots.length,10);assert.equal(ev.filter(k=>k==='sand_prism').length,1);
 enter(43);ev.length=0;
 for(const [k,[x,y]] of [[421,192],[532,247],[432,127],[488,223]].entries()){
  kills=spawned=missionObjects[2*k].opens*5;
  assert(navLine(p,missionObjects[2*k],{x,y})&&navLine(p,{x,y},missionObjects[2*k+1]));assert(navSafe(p,x,y),'gate '+x+' '+y);finishTask(missionObjects[2*k],p);
  Object.assign(p,{x,y,boost:.2,dash:3.25});tick(1,hz);assert.equal(p.dash,0);
  finishTask(missionObjects[2*k+1],p);
 }
 assert.equal(ev.filter(k=>k==='sand_shortcut').length,4);
 enter(46);ev.length=0;const [plate,lens,stone]=missionObjects;
 assert(taskReady(plate));assert(taskReady(lens));assert(!taskReady(stone));
 place(p,lens,1);advanceTasks(.1);assert(!taskReady(stone));
 place(p,plate);advanceTasks(1.65);assert(taskReady(stone));assert.equal(stone.hp,1);
 finishTask(stone,p);assert(ev.includes('sand_reverse'));assert(ev.includes('sand_focus'));
 enter(46);ev.length=0;finishTask(missionObjects[1]);tick(hz*5,hz);
 finishTask(missionObjects[0]);assert(taskReady(missionObjects[2])&&missionObjects[2].hp===5);
 enter(47);ev.length=0;
 for (const [i,w] of [1,4,7].entries()){
  kills=spawned=w*5;foes=[];spawn(468);
  const [x,y]=[[379,231],[613,306],[313,217]][i];assert(navSafe(p,x,y));assert(!thumbZone({x,y},20));Object.assign(p,{x,y,boost:i===1?.12:0});
  tick(1,hz);if(i===1)assert.equal(ev.filter(k=>k==='sand_convoy_safe').length,2);
  tick(hz,hz);
 }
 assert.equal(ev.filter(k=>k==='sand_convoy_safe').length,3);
 enter(47);ev.length=0;kills=spawned=5;spawn(468);place(p,{x:610,y:215});tick(6*hz,hz);
 assert.equal(base.hp,4);assert.equal(ev.filter(k=>k==='sand_convoy_miss').length,1);
 enter(48);ev.length=0;
 for(const o of missionObjects){
  kills=spawned=o.opens*5;reach(2,hz);place(p,o);tick(1,hz);
  const x=o.x+(o.x<468?101:-101),y=o.y+(o.y>200?-51:52);
  assert(navSafe(p,x,y)&&navLine(p,o,{x,y}));
  place(p,{x,y});tick(2*hz,hz);assert(o.done);
 }
 assert.equal(ev.filter(k=>k==='sand_ambush').length,4);
}
console.log('PASS six travel missions and alternate routes at 30/60/120 Hz, gates, SOS, escape lane clearance')
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"));
new Function('checks','require','process','__dirname',footer)(checks,require,process,tests);
