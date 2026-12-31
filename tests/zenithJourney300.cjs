// Regression for light wings and the actual sequence of wins through stage 100.
// Uses a local progress store and an isolated ranking spy. No network or uploads.
const fs=require('node:fs'),path=require('node:path'),{pilotSource}=require('./zenithFlights300.cjs');
const file=process.argv[2]||'campaign.html';
const src=fs.readFileSync(file,'utf8');
function tests(){
 sound=musicOn=cloudEnabled=false;
 const store={},copy=x=>JSON.parse(JSON.stringify(x));
 localStorage.setItem=(k,v)=>{store[k]=JSON.parse(v)};
 const wing=zenith.tether,launch=(n,role)=>{
  clearDebrief();state='play';level=n;link=role?mock(role):null;coopMode=!!link;
  if(link)Object.assign(link,{round:1,started:true,connected:true});
  reset();clearTouch();time=4;
 };
 for(const n of [1,85,90,95,100]){
  launch(n);wing.gain();assert(!wing.view())
 }
 for(const hz of [30,60,120])for(const n of [91,92,93,94,96,97,98,99]){
  launch(n);
  assert(!wing.view());wing.gain(p);
  const dt=1/hz;
  for(let i=0;i<hz;i++){time+=dt;wing.tick(dt,true)}
  assert(Math.abs(wing.view().left-12)<1e-6);
  const e={x:500,y:225,hp:3},heavy={x:686,y:225,hp:3,lock:{at:8},shield:1};
  foes=[e,heavy];
  Object.assign(p,{x:460,y:225,boost:.1});
  wing.tick(dt,false);assert.equal(wing.count,0);
  time+=.5;p.alt=1;wing.tick(dt,false);assert.equal(wing.count,0);
  p.alt=0;wing.tick(dt,false);wing.tick(dt,false);
  assert.equal(wing.count,1);assert.equal(e.hp,3);assert.equal(heavy.shield,0);
  wing.gain();time+=1;wing.tick(dt,false);
  assert(wing.earned&&heavy.frozen>0&&!heavy.lock&&heavy.hp===2);
  wing.gain();time+=12;wing.tick(dt,false);assert(!wing.view()&&wing.count===2);
  assert(!wing.read([2,4,15,1,300,100,290,42]));
  assert(!wing.read([0,4,16,0,0,0,W+10,0]));
  assert(!wing.read([2,4,16,NaN,300,100,290,42]));
  zenith.report(false,false);assert(!zenith.paired(n))
 }
 for(const compact of [false,true]){
  launch(91,'host');wing.gain(ally);time+=1;
  Object.assign(ally,{x:697,y:169,boost:.19,alt:0});spawn(685);
  const f=foes[0];Object.assign(f,{y:120,hp:4,shield:0});
  wing.tick(1/30,false);assert.equal(wing.count,1);
  const frame=copy(compact?compactFrame(link,linkSnapshot()):linkSnapshot()),old=copy(zenith.snapshot());
  launch(91,'guest');applyLinkSnapshot(link,frame);assert.deepEqual(copy(zenith.snapshot()),old);
  const check=copy(old);check[1]=zenith.mark(91)[1];check[6][2]=1;
  assert(!zenith.read(check));assert(!zenith.achieved());assert.deepEqual(copy(zenith.snapshot()),old);
  wing.gain(p);assert.deepEqual(copy(zenith.snapshot()),old)
 }
 console.log('PASS 30/60/120 Hz wing priorities, protection, expiry, twin launches, raw and compact co-op, rejected packets');
 for(const ai of [false,true]){
  const totals=[],rec=[],old={};
  for(let i=1;i<=90;i++)old[i]={score:i,bestTime:55};
  progress={selected:91,unlocked:91,cleared:copy(old),coopCleared:{},failed:{},medals:{90:['星云蓝钻']}};
  window.SkyRank={ready:()=>true,recordResult:o=>rec.push(o),finishCampaign:o=>totals.push(o),isBusy:()=>false};
  link=null;state='ready';level=91;coopMode=ai;clearDebrief();
  const noAdvance=()=>{const n=level;start();assert.equal(state,'win');assert.equal(level,n);closeSalute();resultReadyAt=0};
  for(let n=91;n<=100;n++){
   let rng=61;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
   start();assert.equal(level,n);assert.equal(state,'play');assert(!zenith.tether.earned&&!zenith.achieved());
   // Single continuous session. If the route fails, play a fresh attempt.
   for(let attempt=0;attempt<6;attempt++){
    const think=autopilot('gem',61);
    for(let i=0;i<12600&&state==='play';i++){
     if(!(i%4))think();
     step(1/30,false)
    }
    if(state==='win')break;
    assert.equal(state,'lost');assert.equal(progress.unlocked,n);
    closeSalute();resultReadyAt=0;start();assert.equal(level,n)
   }
   assert.equal(state,'win',n);assert.equal(kills,N);assert(objectiveDone());
   assert.equal(store[CAMPAIGN_KEY].unlocked,Math.min(100,n+1));
   assert.equal(store[CAMPAIGN_KEY].selected,Math.min(100,n+1));
   assert.equal(rec.at(-1).mode,ai?'duo':'solo');assert.equal(rec.at(-1).cleared,n);
   assert.equal(totals.length,0);assert(!store[CAMPAIGN_KEY].cleared[101]);
   if(n===100){
    assert.equal(salute.title,'全境通关');assert.equal($('start').textContent,'返回选关');
    assert.equal($('overlay').dataset.finale,'1');
    $('rRank').onclick();assert.equal(totals.length,1);assert.equal(totals[0].cleared,100);
    assert.equal(totals[0].total,4095+Object.values(ai?progress.coopCleared:progress.cleared).slice(ai?0:90).reduce((sum,o)=>sum+o.score,0))
   }else assert(!$('overlay').dataset.finale);
   noAdvance()
  }
  assert.deepEqual(progress.medals[90],['星云蓝钻']);
  for(let i=1;i<=90;i++)assert.deepEqual(progress.cleared[i],old[i]);
  $('rReplay').onclick();assert.equal(state,'play');assert.equal(level,100);assert(!zenith.inBattle);
  console.log('PASS',ai?'AI':'solo','91 through 100, protected progression, ranking handoff, prior bests, replay on 100')
 }
}
const chapter=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"))
 .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
 .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
new Function('checks','require','process','__dirname',footer)(pilotSource(src)+';('+tests.toString()+')()',require,{argv:['node','test',file]},__dirname);
