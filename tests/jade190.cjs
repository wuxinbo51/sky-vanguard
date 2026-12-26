// node tests/jade190.cjs campaign.html 5  (or mobile-offline/index.html)
// Browser-only fixtures. No production requests, grants, debug hooks or writes to user progress.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {file,load,tap,checkFrame,shot}=require('./android189.cjs');
const html=fs.readFileSync(file,'utf8');
const alias=file.includes('mobile-offline')?'home':'web';
function hooks(){
 sound=musicOn=cloudEnabled=false;
 const ok=(condition,name)=>{if(!condition)throw Error('level '+level+' '+name)};
 const startAt=n=>{clearDebrief();state='play';level=n;link=null;coopMode=false;reset();clearTouch();$('overlay').style.display='none';
  modeUI();return jade.run};
 const place=(o,x,y)=>Object.assign(o,{x,y});
 const tick=(dt=1/30)=>{time+=dt;jade.tick(dt)};
 const render=()=>{hud();draw()};
 function create(i,x=468,y=56){
  spawned=i;ok(spawn(x),'spawn '+i);
  return place(foes.at(-1),x,y)
 }
 function growth(){
  for(const n of [1,6,10,11,12,13,14,15,16,17,18,19,20]){
   const s=startAt(n);
   upgrades=[];fire=true;dragAngle=-Math.PI/2;
   const speed=powerRate(p),counts=[];
   for(const k of [0,4,11,18]){
    kills=k;if(k)rankUp();
    ok((p.tier||0)===counts.length,'tier at '+k);
    if(k===4)ok(powerRate(p)>speed,'rapid fire');
    let total=0;
    for(let j=0;j<12;j++){p.cd=0;shots=[];playerFire();total+=shots.length}
    counts.push(total)
   }
   ok(counts.join(',')==='12,12,16,20','baseline fire counts '+counts);
   if(n<11)continue;
   kills=40;rankUp();
   ok(city.apex&&s.stats.upgrades===3&&s.stats.apex===1,'full growth');
   const previous=city.school;
   const fresh=startAt(n);
   ok(!city.apex&&!p.tier&&!fresh.volley&&!fresh.salvos&&city.school!==previous,'fresh sortie');
   traceBegin();kills=6;rankUp();
   ok(city.drop&&recording.events.some(e=>e.type==='sky_drop'&&e.kind===city.drop.type),'named drop');
   const prize=city.drop.type;
   place(p,city.drop.x,city.drop.y);tick();
   ok(!city.drop&&recording.events.some(e=>e.type==='sky_claim'&&e.kind===prize),'auto pickup');
   recording=null
  }
  startAt(12);p.energy=20;waveWait=0;create(2);tick();
  ok(p.energy===8&&p.driveUntil>time&&p.splitUntil>time,'overdrive reserves repairs');
  startAt(11);link={started:true};jade.init();kills=4;rankUp();
  ok(!jade.run&&!p.tier,'linked campaign unchanged');link=null;
  startAt(21);kills=4;rankUp();ok(!jade.run&&!p.tier,'next chapter unchanged');
  return 'same tier counts, apex, reroll, drop, overdrive and scope'
 }
 function combined(){
  const s=startAt(11);
  place(p,468,326);walls=[];upgrades=[];fire=true;dragAngle=-Math.PI/2;
  const e=create(1,468,90);s.lastEcho={x:322,y:214,dir:-1.2};
  jade.intercept({team:'player',jade:'echo',x:508,y:67,r:4},508,109);
  jade.hit(e,{team:'player'});
  ok(s.volley?.kind==='echo'&&s.stats.blastMarks===1,'ghost tags, pilot detonates');tick();
  ok(s.swarm.length&&s.volley.armed,'formation enters the firing lane');
  for(let i=0;i<4;i++){
   p.cd=0;shots=[];playerFire();
   ok(shots.filter(b=>b.jade==='link').length===(i<3?3:0),'limited partner shots');
   ok(shots.filter(b=>b.jade==='riposte').length===(i<3?6:0),'limited pilot fan')
  }
  render();return s.stats
 }
 function gate(){
  const s=startAt(11),q=s.gate;
  joy=[0,-1];
  for(let i=0;i<25&&q.mode!=='record';i++)step(1/30,false);
  ok(q.mode==='record','reachable on joystick');
  joy=[0,0];upgrades=['double'];fire=true;
  const t0=time;dragAngle=-1.1;playerFire();ok(q.log.length===2,'double fire captured');
  const logged=shots.map(({x,y,vx,vy,r,bounce})=>[x,y,vx,vy,r,bounce]);shots=[];
  for(let i=1;i<300;i++){
   place(p,325+Math.sin(i/50)*65,311-i/3);p.dir=i/100;tick();
   if(i===100){p.cd=0;dragAngle=-.6;playerFire();shots=[]}
  }
  ok(q.mode==='record'&&time-t0<10,'not early');tick(.03334);
  ok(q.mode==='play'&&q.ghost&&Math.abs(q.ghost.x-325)<2.1,'ten second delay');
  ok(shots.length===2&&shots.every((b,i)=>b.jade==='echo'&&[b.x,b.y,b.vx,b.vy,b.r,b.bounce].every((v,j)=>v===logged[i][j])),'exact origins and velocities');
  for(let i=0;i<145;i++)tick();place(p,607,315);ok(s.stats.echoShots===4,'neither skipped nor duplicated');
  ok(Math.abs(q.ghost.y-(311-145/3))<1,'position');ok(Math.abs(q.ghost.dir-1.45)<.01,'facing');
  render();return s.stats
 }
 function seal(l){
  const s=startAt(l),q=s.gate;place(p,q.x,q.y);tick();playerFire();shots=[];
  tick(10.1);tick(10.1);
  ok(q.mode==='armed','keep good recording for the boss');
  const boss=create(N-1,468,126);
  ok(boss.seal&&s.stats.recalls===1,'summon existing recording');
  tick();ok(shots.some(b=>b.jade==='echo'),'recall fired');
  jade.hit(boss,{team:'player'});ok(boss.seal>0,'resists one shot');
  jade.hit(boss,shots.at(-1));ok(!boss.seal&&s.stats.cross===1&&boss.aceRecover>0,'crossfire break');
  ok(s.volley?.kind==='breach'&&s.volley.left===5,'joint break reloads five volleys');
  p.cd=0;fire=true;shots=[];playerFire();
  ok(s.stats.twinVolley===1&&(l!==20||s.stats.joined===1),'echo and carrier broadside');
  startAt(l);const ring=create(N-1,468,141);
  jade.intercept({team:'player',jade:'echo',x:379,y:141,r:4},373,144);
  ok(ring.lit>time,'echo charges outer ring');jade.hit(ring,{team:'player'});ok(!ring.seal&&jade.run.stats.cross===1,'follow-up through halo');
  startAt(l);const fresh=create(N-1);for(let i=0;i<7;i++)jade.hit(fresh,{team:'player'});
  ok(fresh.seal===0,'independent break');return s.stats
 }
 function mirrorSeal(){
  const s=startAt(20),q=s.gate;place(p,q.x,q.y);tick();playerFire();shots=[];
  tick(10.2);tick(10);const boss=create(N-1,756,92);tick();
  jade.intercept({team:'player',jade:'echo',x:182,y:190,r:4},182,202);
  ok(boss.lit>time,'opposite projection lights shield');render();return jade.hint()
 }
 function weapons(){
  for(const [l,i,k] of [[12,0,'laser'],[12,5,'bomb'],[17,5,'cloak'],[17,0,'mirror'],[19,6,'nova']]){
   const s=startAt(l),e=create(i);ok(e.prizeType===k,'type '+k);
   kill(e,'player');ok(s.weapon?.kind===k,'pickup '+k);
   const target=create(3,450,185);target.hp=6;target.shield=0;
   walls=[];place(p,450,288);p.dir=-Math.PI/2;fire=true;dragAngle=p.dir;
   playerFire();
   const incoming={team:'enemy',life:2,x:450,y:253,vx:0,vy:190,alt:0,r:3};
   const rear={...incoming,y:325,vy:-190};shots.push(incoming,rear);
   tick();
   if(k==='mirror')ok(incoming.team==='player'&&incoming.vy<0&&rear.team==='enemy','front reflect only');
   if(k==='cloak')ok(jade.hidden&&incoming.life===0,'cloak');
   if(k==='laser')ok(s.laser&&target.hp<6,'laser cut');
   if(k==='bomb'){ok(s.bombs.length>0,'bomb marked');tick(.42);ok(target.hp<6,'area hit')}
   if(k==='nova')ok(shots.filter(b=>b.jade==='nova').length===6,'nova');
   render();tick(8.1);ok(!s.weapon&&!jade.hidden,'expiry '+k)
  }
  const prism=startAt(12);jade.beginWave(4);kill(create(20),'player');
  walls=[];place(p,468,320);p.dir=-Math.PI/2;fire=true;dragAngle=p.dir;
  const group=[468,420,516].map((x,i)=>Object.assign(create(21+i,x,160),{hp:6,shield:0}));
  tick();
  ok(prism.laser?.rays.length===3&&group.every(e=>e.hp===5),'three lanes, one hit per target');
  return 'laser, prism, bomb, cloak, mirror, nova'
 }
 function rival(){
  const s=startAt(13);
  place(p,116,154);const e=create(2,468,88);
  ok(e.falcon,'first meeting');e.hp--;tick(1.5);tick(1.42);
  ok(s.outpost.life<=0,'outpost destroyed');tick(1.1);
  ok(!foes.includes(e)&&s.stats.falcon===1,'retreat');
  ok(s.volley?.kind==='missile','rival unlocks seekers');
  const after=startAt(15),boss=create(N-1);
  ok(after.memory.lane===0&&after.memory.scars>=1&&boss.marks>=1,'persist lane');
  tick(1.6);ok(boss.dive?.x<340,'uses old lane');boss.hp=0;kill(boss,'player');
  startAt(19);const revenge=create(6,477,139);
  ok(revenge.falcon&&revenge.marks>=2&&revenge.prizeType==='nova','scar and upgraded craft');tick(1.5);render();
  return {style:revenge.plan,scars:revenge.marks}
 }
 function chain(){
  const s=startAt(14),node=s.nodes[0],at=node.y+131;
  const e=create(1,node.x,at);
  const b={x:node.x,y:node.y+4,r:4,team:'player',alt:0};
  for(let i=0;i<2;i++)ok(jade.intercept(b,node.x,node.y+32),'support hit');
  ok(s.falls.length===1,'fall');tick(.9);ok(!foes.includes(e)&&s.stats.linked===1&&s.hot.length,'collapse + pipe');
  ok(s.stats.buried===1&&!s.battery,'gun under island silenced');
  ok(s.volley?.kind==='shock','island shockwave');
  const pool=s.hot[0];place(p,pool.x,pool.y);p.alt=1;const hp=p.hp;
  tick(.7);ok(p.hp===hp,'fly above leak');p.alt=0;tick(.41);ok(p.hp===hp-1,'leak hurts');
  render();tick(5);ok(!s.hot.length,'leak clears');return s.stats
 }
 function carrier(){
  const s=startAt(18),a=s.ship,[engine,gun]=a.parts;
  const initial=base.x;ok(!engine.hp&&!gun.hp,'damaged start');
  const repairPart=m=>{place(p,base.x+m.dx,base.y+m.dy);for(let i=0;i<28;i++)tick()};
  repairPart(gun);ok(gun.hp===1&&!engine.hp&&base.x===initial,'gun first');
  repairPart(engine);tick();ok(engine.hp===1&&base.x>initial,'engine online');
  const frag=m=>{base.shield=0;a.buffer=0;const x=base.x+m.dx,y=base.y+m.dy;
   ok(jade.intercept({team:'enemy',alt:0,r:3,x,y},x,y-18),'module damage')};
  for(const m of a.parts)for(let i=m.hp;i>0;i--)frag(m);
  ok(a.parts.every(m=>!m.hp),'four modules destructible');render();
  const z=startAt(16),b=z.ship;
  for(let i=0;i<185;i++)tick();ok(b.alarm&&b.course===-1,'lock');
  place(p,639,239);for(let i=0;i<82;i++)tick();
  ok(b.course===1&&z.stats.evade===1,'steering evades');
  return [s.stats,z.stats]
 }
 function pacing(){
  const lengths=[12,12,13,13,13,13,13,14,14,15];
  for(let n=11;n<=20;n++){
   const s=startAt(n),waves=waveCount();
   ok(waves===lengths[n-11]&&N===5*waves,'wave count');
   const acts=new Set();
   for(let i=0;i<waves;i++){
    jade.beginWave(i);acts.add(s.act);
    const {cap,interval,rest}=jade.pressure(i);
    ok(jade.order(i)&&jade.threat(i)&&interval>0&&cap<=4&&rest<3,'wave '+i);
   }
   ok(acts.size===3&&s.act===2,'three acts');
   if(s.nodes.length)ok(s.stats.islands===2,'new island for each act')
  }
  const z=startAt(16),a=z.ship;
  base.hp=3;
  for(let i=0;i<1100&&!(z.stats.evade>=3);i++){
   if(a.alarm)place(p,468+171*a.alarm.side,239);
   tick()
  }
  ok(z.stats.evade===3&&a.burst>time&&base.hp===4&&p.rapid>=5,'third evasion rewards');
  for(const n of [15,20]){
   const s=startAt(n),e=create(N-1,468,20);
   ok(e.sections===(n===15?3:4)&&e.section===1,'duel start');
   for(let j=2;j<=e.sections;j++){
    e.seal=0;e.hp=e.edge-1;jade.advanceDuel(e);
    ok(e.section===j&&e.wings?.length===2,'no skipped phase');
    for(let i=0;i<40;i++){tick();ok(e.y>=e.r,'visible during turn')}
    ok(e.wings.some(m=>m.aim),'telegraph wing fire');
    const hud=updateBossHud();
    ok(hud.phase===j&&hud.status==='locked','actual phase shown');
    if(n===20)ok($('crownMode').textContent===j+'/4','visible duel progress');
    const m=e.wings[0];
    jade.intercept({x:m.x,y:m.y,team:'player',jade:'echo',r:4,alt:0},m.x,m.y+12);
    ok(!m.hp&&e.wings[1].hp,'echo knocks out one wing');
    for(let i=0;i<6&&e.wings;i++){time+=.35;jade.hit(e,{team:'player'})}
    ok(!e.wings&&e.seal>0&&s.stats.wingDown===2*(j-1),'direct fire opens next shield')
   }
  }
  startAt(20);const boss=create(N-1,468,115);
  boss.seal=0;boss.hp=boss.edge;jade.advanceDuel(boss);
  for(let i=0;i<40;i++)tick();
  render();return 'three acts, evasion reward, all boss transitions'
 }
 function rescue(){
  // Both beacons must work from a standstill, including the default heading.
  for(const side of [-1,1]){
   const s=startAt(18),a=s.ship;
   const x=base.x;
   place(p,468+171*side,239);p.alt=1;tick();
   ok(!s.stats.steer&&base.x===x,'no high-altitude turn');
   p.alt=0;tick();
   ok((base.x-x)*side>0&&!a.parts[0].hp&&s.stats.boosts===1,'immediate thrust');
   for(let i=0;i<40;i++)tick();
   ok(s.stats.steer===1&&Math.abs(base.x-x)>114,'held beacon is one crossing')
  }
  const s=startAt(18),a=s.ship;
  for(let i=0;i<175;i++)tick();
  ok(a.alarm&&a.alarm.side===1,'green beacon first');
  place(p,639,239);
  for(let i=0;i<130;i++)tick();
  ok(s.stats.evade===1&&a.parts[0].hp&&a.parts[1].hp&&s.salvos===3,'emergency rescue and counter');
  ok(s.stats.overheat===1&&p.rapid>0,'successful dodge gives overdrive');
  const shoot=()=>{shots=[];p.cd=0;fire=true;dragAngle=-1.57;playerFire();return shots.filter(b=>b.jade==='riposte').length};
  ok(!shoot()&&s.salvos===3,'no ammo lost between waves');
  create(3,639,64);tick();
  for(let i=0;i<3;i++){
   ok(shoot()===6,'counter shot');
   if(i<2){
    ok(!shoot()&&s.salvos===2-i,'regular fire during turn does not spend a charge');
    tick(.53)
   }
  }
  ok(!shoot()&&!s.salvos,'three salvos only');
  const node=s.nodes[0];
  for(let i=0;i<2;i++)jade.intercept({team:'player',x:node.x,y:node.y,r:4,alt:0},node.x,node.y+20);
  tick(.91);ok(s.stats.salvage===1&&s.stats.patches===2,'island salvages a damaged module');
  startAt(18);for(let i=0;i<188;i++)tick();
  render();return s.stats
 }
 function spray(){
  const s=startAt(19);place(p,468,326);p.dir=-Math.PI/2;dragAngle=p.dir;fire=true;
  for(let i=0;i<3;i++){
   const f=create([6,31,56][i]);kill(f,'player');const w=s.weapon;
   ok(w.kind==='nova'&&w.tier===i+1,'trophy strength');
   tick(2);ok(w.end-time>5.99,'intermission held');
   tick(1.5);ok(w.reserve===0&&w.end-time<6,'bounded reserve');
   const e=create([7,32,57][i],468,86);
   tick();ok(s.swarm.length>=2,'diving escort');
   for(let j=0;j<2;j++){
    p.cd=0;shots=[];playerFire();
    ok(shots.filter(b=>b.jade==='nova').length===6+i*2,'spread consecutive volleys');
    tick(.251)
   }
   const b=shots.find(b=>b.jade==='nova');
   for(const m of s.swarm.slice(0,2)){
    const bullet={...b,x:m.x,y:m.y};jade.intercept(bullet,m.x,m.y+14);
    jade.intercept(bullet,m.x,m.y+14)
   }
   ok(s.stats.drones===2*(i+1)&&s.stats.sweeps===i+1,'two distinct targets');
   ok(w.second,'second escort formation queued');
   tick(2.87);tick();
   ok(w.reinforced&&s.swarm.length&&s.stats.escorts===(i+1)*2,'renewed targets during each trophy');
   if(i<2){
    kill(e,'player');tick(6.2);ok(!s.weapon&&!s.swarm.length,'clear trophy and escorts')
   }
  }
  for(const b of shots){b.x+=b.vx*.28;b.y+=b.vy*.28}
  tick();render();return s.stats
 }
 function tactics(){
  const s=startAt(13),r=create(2);
  tick(1.5);ok(r.dive?.need===2,'ace tells');
  jade.hit(r,{team:'player'});jade.hit(r,{team:'player'});
  ok(!r.dive&&s.stats.interrupts===1,'shoot down the dive');
  tick(1.8);ok(s.stats.saved===1,'outpost preserved');
  create(3,466,149);tick(.32);ok(s.stats.reply===1,'outpost fires back');
  const g=startAt(11),q=g.gate;
  place(p,q.x,q.y);tick();playerFire();shots=[];
  place(p,468,318);tick(10.1);tick(10.1);tick(2.01);
  jade.beginWave(waveCount()-1);
  place(p,q.x,q.y);tick();tick();
  ok(g.stats.records===1&&g.stats.relay===1&&q.ghost,'final gate reuses tape');
  const z=startAt(17);kill(create(0),'player');
  place(p,468,321);p.dir=-Math.PI/2;
  const tip={x:468,y:290,vx:0,vy:230,team:'enemy',life:2,alt:0,r:3};
  shots=[tip,{...tip,x:470}];tick();
  ok(z.stats.reflect===2&&z.stats.mirrorFan===1&&shots.length===4,'bounded mirror riposte');
  render();return 'gate relay, rival interruption and mirror fan'
 }
 function pincer(){
  const s=startAt(11),q=s.gate;
  place(p,q.x,q.y);walls=[];tick();
  fire=true;dragAngle=-Math.PI/2;playerFire();shots=[];fire=false;
  const e=create(1,460,110);place(p,625,315);tick(10.04);
  ok(q.ghost&&e.paint>time&&s.stats.designated===1,'opening replay tags a new lane');
  ok(q.log.length===s.stats.echoShots,'tag does not duplicate the tape');
  jade.hit(e,{team:'ally'});ok(!s.stats.pincer,'wingman cannot spend player tag');
  jade.hit(e,{team:'player'});
  ok(s.stats.pincer===1&&s.volley.left===4,'wide angle earns exactly one extra burst');
  tick();ok(s.volley.left===4&&s.volley.armed,'four bursts ready');
  render();return s.stats
 }
 function ordnance(){
  const s=startAt(12);walls=[];kill(create(0),'player');
  place(p,468,314);p.dir=dragAngle=-Math.PI/2;fire=true;
  const lead=create(1,468,138),side=create(2,615,138);
  lead.hp=1;side.hp=6;side.shield=lead.shield=0;tick();
  ok(s.stats.refract===1&&side.hp===5&&!s.prism,'one prism ricochet');
  kill(create(5),'player');fire=false;
  s.bombs=[{x:615,y:138,end:time}];side.hp=1;
  const next=create(6,436,138);next.hp=1;next.shield=0;tick();
  ok(s.stats.chainBomb===1&&s.bombs.length===1&&s.bombs[0].second,'queued one follow-up');
  tick(.31);ok(!s.bombs.length&&!s.fuse&&next.hp<=0,'chain stops after second blast');
  const r=startAt(13),ace=create(2);tick(1.5);
  for(let i=0;i<3;i++)jade.hit(ace,{team:'player'});
  ok(r.stats.interrupts===1&&r.stats.pursuit===1&&shots.filter(b=>b.jade==='hunter').length===2,'pursuit after interrupt');
  const island=startAt(14),n=island.nodes[0];walls=[];
  const f=create(1,n.x+154,n.y+131),b={team:'player',x:n.x,y:n.y,r:4,alt:0};
  for(let i=0;i<2;i++)jade.intercept(b,n.x,n.y+17);
  for(let i=0;i<27;i++)tick();
  ok(!foes.includes(f)&&island.stats.drawnIn&&island.stats.crush,'fall pulls a nearby enemy into the impact');
  return 'prism, bounded bombing, pursuit, falling island'
 }
 function deflect(){
  const s=startAt(17);kill(create(0),'player');
  place(p,440,260);p.dir=Math.PI;fire=true;dragAngle=0;aimGuide=null;
  const b={x:514,y:260,vx:-189,vy:0,team:'enemy',life:2,alt:0,r:3};
  const back={...b,x:366,vx:189},away={...b,vx:189},high={...b,alt:1};
  shots=[b,back,away,high];tick();
  ok(b.reflected&&[back,away,high].every(z=>z.team==='enemy')&&s.stats.reflect===1,'mirror follows aim and checks approach and altitude');
  render();return s.stats
 }
 function counter(){
  const s=startAt(18),a=s.ship;
  walls=[];place(p,468,308);p.hp=1;
  const resolve=escaped=>{
   a.next=0;a.alarm={index:1,side:1,end:time,x:base.x+a.parts[1].dx+(escaped?100:0),y:320};tick()
  };
  resolve(true);resolve(true);
  ok(a.streak===2&&s.stats.lastRescue===1&&s.salvos===3,'clutch shield only once');
  const e=create(2,468,108);
  const fireAt=angle=>{p.cd=0;fire=true;dragAngle=angle;shots=[];playerFire();return shots};
  ok(fireAt(Math.PI/2).length>0&&s.salvos===3,'backward fire is still ordinary');
  for(let i=0;i<3;i++){
   tick(.53);fireAt(-Math.PI/2);
   ok(shots.filter(b=>b.jade==='riposte').length===6&&s.salvos===2-i,'aimed counter');
  }
  const pellet=shots.find(b=>b.jade==='riposte');
  const enemy={x:465,y:111,team:'enemy',life:1},heavy={...enemy,heavy:true};
  shots.push(enemy,heavy);jade.hit(e,pellet);jade.hit(e,pellet);
  ok(!enemy.life&&heavy.life&&s.stats.counterShock===1,'last spread clears normal rounds only once');
  resolve(false);ok(!a.streak,'hit resets chain');
  resolve(true);ok(a.streak===1&&s.salvos===3&&!shots.some(b=>b.jade==='echo'),'recover after missed dodge');
  render();return s.stats
 }
 function focus(){
  for(const n of [15,20]){
   const s=startAt(n),e=create(N-1,468,145);
   e.section=e.sections;e.seal=1;place(p,468,310);walls=[];
   jade.hit(e,{team:'player'});ok(e.opening?.hits===0,'open target');
   for(let i=0;i<3;i++){
    tick(.32);p.cd=0;shots=[];fire=true;dragAngle=-Math.PI/2;playerFire();
    const b=shots.find(b=>b.pull===time);ok(b,'shot linked to trigger');
    jade.hit(e,b);jade.hit(e,b);
    ok(e.opening.hits===i+1,'one pull earns one hit')
   }
   ok(s.stats.focusBreak===1&&!!s.stats.finalSalute===(n===20),'distinct last phase');
   render()
  }
  return 'three trigger pulls and final carrier attack'
 }
 function outcome(l,win){
  startAt(l);kills=win?N:3;aceDown=win&&bossStage();time=44;finish(win,win?'':'战机受损');render();return state
 }

 function battle(n,ai,seed){
  let rng=seed;const prior=Math.random;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  level=n;state='play';coopMode=ai;link=null;clearTouch();reset();
  let target,route=[],planAt=0,seen=[],shield=false;
  for(let i=0;i<10800&&state==='play';i++){
   if(i%4===0){
    const pick=q=>d(q,p)+(clearShot(p,q)?0:170)+(q.ace&&q.aceRecover>0?-250:q.lock?-130:q.prizeType?-70:0);
    const obj=foes.slice().sort((a,b)=>pick(a)-pick(b))[0];
    const gate=jade.run.gate;
    fire=!!obj&&!p.alt;dragAngle=obj?angle(p,obj):null;
    if(p.energy>=4&&p.hp<=2)healPlane('test');
    if(targets().some(b=>b.hp<=3&&d(p,b)<REPAIR_RADIUS)&&p.energy>=REPAIR_COST)repair();
    joy=[0,0];let dest;
    if(obj){
     if(target!==obj||planAt<time){route=routeToFire(p,obj);target=obj;planAt=time+.44}
     while(route.length&&d(route[0],p)<8)route.shift();
     if(!clearShot(p,obj)||d(p,obj)>176)dest=route[0]||obj;
     if(d(obj,p)<70)dest={x:p.x*2-obj.x,y:p.y*2-obj.y};
    }else if(d(p,base)>158)dest={x:base.x-50,y:base.y-32};
    if(gate?.mode==='idle'&&(!jade.run.stats.records||d(gate,p)<180))dest=gate;
    if(dest)joy=[Math.cos(angle(p,dest))*.92,Math.sin(angle(p,dest))*.92];
   }
   step(1/30,false);
   for(const e of foes){
    const k=e.falcon?'赤隼':e.ace?'首领':e.prizeType;if(k&&!seen.includes(k))seen.push(k);
    if(e.seal)shield=true;
   }
   if(i%150===0&&state==='play'){draw();hud()}
   if(!Number.isFinite(p.x+base.x+base.hp+p.hp+time))throw Error('Invalid state '+n);
  }
  Math.random=prior;
  return {n,ai,seed,state,kills,N,time:+time.toFixed(1),hp:p.hp,base:base.hp,seen,shield,stats:jade.run.stats}
 }

 return {growth,combined,gate,seal,mirrorSeal,weapons,rival,chain,carrier,pacing,rescue,spray,tactics,pincer,ordnance,deflect,counter,focus,outcome,get:()=>[level,state],redraw(){draw();return worldArt.active&&(level<=10||level>20||bplus.masonry)},battle}
}
async function mechanics(browser){
 const fixture={init:()=>{},html:html.replace('function loop(t){',()=> 'window.gameQA=('+hooks.toString()+')();function loop(t){if(state!=="ready")return;')
  .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();')
  .replace(/<script src="sky-rank\.js[^>]+><\/script>/,'')};
 const {p,close}=await load(browser,'appleApp',file,fixture);
 try{
  await p.waitForFunction(()=>window.gameQA);
  const qa=(op,...args)=>p.evaluate(([f,args])=>gameQA[f](...args),[op,args]);
  const snap=async name=>{if(!process.env.SKY_SHOTS)return;await p.waitForFunction(()=>gameQA.redraw());return shot(p,alias+'-'+name)};
  await p.setViewportSize({width:915,height:412});await checkFrame(p,915,412);
  await p.waitForTimeout(320);
 for(const name of ['growth','combined','gate','weapons','rival','chain','carrier','pacing','rescue','spray','tactics','pincer','ordnance','deflect','counter','focus']){
  console.log(name,await qa(name));await snap('test-'+name)
 }
 for(const n of [15,20])console.log('shield',n,await qa('seal',n));
 console.log(await qa('mirrorSeal'));await snap('test-mirror');
 for(const [n,win,want] of [[10,true,[11,'play']],[11,false,[11,'play']],[15,true,[16,'play']],[20,true,[21,'play']]]){
  assert.equal(await qa('outcome',n,win),win?'win':'lost');
  await p.waitForTimeout(2880);
  await snap('debrief-'+n);
  await p.locator('#s21start').tap();await p.waitForTimeout(210);
  assert.deepEqual(await qa('get'),want);
  console.log('debrief',n,win,want)
 }

  const rounds=Number(process.argv[3]||1);
  let total=0,won=0,crosses=0;
  for(let seed=1;seed<=rounds;seed++)for(let n=11;n<=20;n++)for(const ai of [false,true]){
   const x=await qa('battle',n,ai,60+seed);
   assert(['win','lost'].includes(x.state),'stalled '+JSON.stringify(x));
   if(x.state==='win'){
    assert.equal(x.kills,x.N);won++;
     assert.equal(x.stats.upgrades,3);assert.equal(x.stats.apex,1);
    assert(x.time>80,'short battle '+JSON.stringify(x));
    if(n===11)assert(x.stats.replays>=3);
    if(n===13||n===19)assert.equal(x.stats.falcon,3);
    if(n===19)assert(x.stats.nova>0&&x.stats.escorts>=2,'no trophy window');
    if(n===15||n===20){
     assert.equal(x.stats.wingDown,n===15?4:6);
     assert.equal(x.stats.breaks,n===15?3:4)
    }
   }
   if(x.stats.cross)crosses++;
   if(n===11)assert(x.stats.replays&&x.stats.echoShots);
   total++
  }
  console.log('PASSED',file,total,'completed',won,'wins',crosses,'crossfires')
 }finally{await close()}
}
async function touch(browser){
 const fixture={
  init:()=>localStorage.setItem('sky-vanguard.campaign.v1',JSON.stringify({selected:10,unlocked:10,cleared:{10:{score:5213,bestTime:75}}})),
  html:html.replace('function loop(t){','window.battleCheck=()=>[state,level,!!jade.run,!!ally,mission().name,bplus.masonry,progress.cleared[10]?.score,progress.unlocked];function loop(t){')
 };
 const {p,close}=await load(browser,alias==='web'?'appleApp':'portrait',file,fixture);
 try{
  await p.waitForFunction(()=>window.battleCheck&&battleCheck()[1]===11);
  assert.match(await p.locator('#s21stageName').textContent(),/时空僚机/);
  await tap(p,'s21route');
  const names=await p.locator('#campaignSelect button[data-num] span').allTextContents();
  assert.deepEqual(names,['时空僚机','截获火力','赤隼来袭','悬岛崩落','双影破盾','浮空母舰','镜盾猎场','带伤突围','赤隼改装','龙渊合击']);
  assert.equal(await p.locator('#campaignSelect button[data-num="12"]').isDisabled(),true);
  await shot(p,alias+'-maps');await tap(p,'s21pick');
  for(const ai of [false,true]){
   await tap(p,ai?'s21allyMode':'s21soloMode');
   await p.waitForFunction(()=>battleCheck()[5]&&battleCheck()[0]==='play');
   await p.waitForTimeout(300);
   assert.deepEqual(await p.evaluate(()=>battleCheck()),['play',11,true,ai,'时空僚机',true,5213,11]);
   await checkFrame(p,393,alias==='web'?854:715);await shot(p,alias+'-11'+(ai?'ai':'solo'));
   await tap(p,'s21pause');await tap(p,'s21start');await tap(p,'s21exit');

   await p.waitForFunction(()=>battleCheck()[0]==='ready');
   const save=await p.evaluate(()=>JSON.parse(localStorage.getItem('sky-vanguard.campaign.v1')));
   assert(save.cleared[10].score===5213&&!save.cleared[11]&&save.selected===11&&save.unlocked===11);
   await p.waitForTimeout(250);
  }
  console.log('PASSED',file,'old save, ten names, solo and AI launch, pause, exit and score')
 }finally{await close()}
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-extensions','--disable-background-networking','--disable-accelerated-2d-canvas']});
 try{await touch(browser);await mechanics(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
