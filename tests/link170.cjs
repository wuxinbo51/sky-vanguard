// Reproducible offline network lab. No signaling, game data or artwork leaves the process.
// node tests/link170.cjs campaign.html [path-to-v0.16.10]
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const {createCanvas,Image}=require('@napi-rs/canvas');
const target=process.argv[2]||'campaign.html',before=process.argv[3];
function game(file,opt={}){
 const src=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0];
 const session=src.match(/const session=({role,code,token:randomHex.*?});/)[1].replace("randomHex()","'test'");
 const noop=()=>{},els={},canvas=createCanvas(1404,648);
 const node=id=>new Proxy({style:{setProperty:noop,removeProperty:noop},dataset:{},getContext:()=>canvas.getContext('2d'),
  classList:{add:noop,toggle:noop,remove:noop,contains:()=>false},querySelector:el,querySelectorAll:()=>[],getBoundingClientRect:()=>({width:936,height:432,x:0,y:0}),
  hidden:true,value:'',textContent:'',innerHTML:'',children:[],replaceChildren(){this.children=[]},appendChild(v){this.children.push(v)},append(...v){this.children.push(...v)}},{get:(a,k)=>a[k]??noop});
 const el=id=>els[id]??=node(id);
 const ctx={canvas,assert,console,URL,URLSearchParams,location:new URL('https://local.invalid/'),performance:{now:()=>ctx.t},t:0,
  navigator:{},localStorage:{getItem:()=>null,setItem:noop},document:{body:el('body'),createElement:name=>name==='canvas'?createCanvas(1,1):node(name),querySelector:el,getElementById:el,addEventListener:noop,querySelectorAll:()=>[],hidden:false},
  setTimeout:noop,setInterval:noop,addEventListener:noop,requestAnimationFrame:noop,clearTimeout:noop,clearInterval:noop,innerWidth:936,innerHeight:432,matchMedia:()=>({matches:true,addEventListener:noop}),TextEncoder,
  crypto,AbortController,Image:class extends Image{set src(s){super.src=fs.readFileSync(path.join(path.dirname(file===before?'campaign.html':file),s))}},...opt};
 els['#s21horizon']=createCanvas(1404,648);ctx.window=ctx;
 vm.runInNewContext(src.slice(0,src.indexOf('reset();cloudInit()'))+'const mock=(role,code="TEST22")=>('+session+');sound=musicOn=cloudEnabled=false;reset();window.run=cmd=>eval(cmd);})();',ctx);
 return ctx
}
function stream(file){
 const ctx=game(file);
 return ctx.run(`(()=>{
 const modern=typeof compactFrame==='function',result=[];
 for(let stage of [1,2]){
  let seed=941;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  level=stage;state='play';coopMode=true;link=mock('host');window.t=0;
  Object.assign(link,{connected:true,compatible:true,started:true,round:1,stage,lastSend:-Infinity,pingAt:1e6});
  reset();clearTouch();fire=true;
  const rows=[],pending=[];let inp=0;
  const chan={readyState:'open',bufferedAmount:0,send(data){
   const m=JSON.parse(data);
   if(m.type==='snapshot'){
    rows.push(new TextEncoder().encode(data).length);
    if(modern){
     if(!m.walls)assert.equal(m.rev,link.wallAck);
     const fields=expandFrame({...link,wallData:JSON.parse(link.wallKey)},m);
     assert.equal(fields.host.x,Math.round(p.x*100)/100);assert.equal(fields.foes.length,foes.length);
     assert.equal(fields.guest.hp,ally.hp);assert.equal(fields.walls.length,walls.length)
    }
    if(m.seq%10)pending.push({due:window.t+100,m})
   }
  }};
  link.channel=link.fast=chan;
  for(let i=0;i<60*16;i++){
   const at=window.t=i*1000/60;link.lastInput=at;
   joy=[Math.cos(at/840),Math.sin(at/840)];
   const control={x:Math.sin(at/940),y:Math.cos(at/940),fire:true};
   while(pending[0]?.due<=at){const m=pending.shift().m;receiveLinkInput(link,{type:'input',seq:++inp,round:1,snap:m.seq,rev:m.rev,...control})}
   link.input=control;step(1/60);linkTick(at);
   assert.equal(state,'play')
  }
  const total=rows.reduce((a,b)=>a+b,0);
  rows.sort((a,b)=>a-b);
  result.push({stage,packets:rows.length,bytes:total,p95:rows[Math.ceil(rows.length*.95)-1],kills,score,time})
 }
 walls=[];
 const stalls=[];
 for(const [key,speed] of [['ally',170],['s1',475]]){
  const from={x:100,y:100,dir:0,rawX:100,rawY:100};
  const obj={x:100+speed*.04,y:100,dir:0,hp:1};
  const ses={visual:{at:0,span:40,points:new Map([[key,from]])},snapshotGap:40};
  let x=100,last=0;
  for(let i=1;i<=160;i++){let p=linkVisualPoint(ses,key,obj,i);if(p.x>x+1e-7)last=i;assert(p.x>=x);x=p.x}
  const cap=linkVisualPoint(ses,key,obj,900).x;
  assert(cap-obj.x<=(speed===170?14:35));assert.equal(cap,x);
  stalls.push(160-last)
 }
 return {result,stalls}
 })()`)
}
function battle(file){
 const ctx=game(file);
 ctx.run(`(()=>{
 let seed=551;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const wire=m=>JSON.parse(JSON.stringify(m,(k,v)=>typeof v==='number'?Math.round(v*100)/100:v));
 for(let n=1;n<=100;n++){
  state='play';level=n;coopMode=true;link=mock('host');Object.assign(link,{connected:true,started:true,compatible:true,round:1});reset();
  step(.016);const h=link,original=wire(linkSnapshot()),first=wire(compactFrame(h,original));
  assert.deepEqual(JSON.parse(JSON.stringify(expandFrame({},wire(first)).foes)),original.foes);
  assert.deepEqual(JSON.parse(JSON.stringify(unpackPlane(first.host))),original.host);
  const g=mock('guest');link=g;applyLinkSnapshot(g,wire(first));assert.equal(g.lastSnapshotSeq,1);assert.equal(level,n);
  const wallCount=walls.length;assert.equal(wallCount,first.walls.length);
  receiveLinkInput(h,{type:'input',seq:1,round:1,rev:first.rev,snap:1});
  const delta=wire(compactFrame(h,{...original,seq:2}));assert(!delta.walls);
  applyLinkSnapshot(g,wire(delta));assert.equal(g.lastSnapshotSeq,2);
  if(original.walls.length){
   const updated={...original,walls:original.walls.slice(1)};
   const lost=wire(compactFrame(h,{...updated,seq:3}));assert(lost.walls);
   receiveLinkInput(h,{type:'input',seq:2,round:1,rev:first.rev,snap:2});
   const retry=wire(compactFrame(h,{...updated,seq:4}));assert(retry.walls);
   applyLinkSnapshot(g,wire(retry));applyLinkSnapshot(g,wire(first));applyLinkSnapshot(g,wire(lost));
   assert.equal(g.lastSnapshotSeq,4);assert.equal(walls.length,wallCount-1);
   applyLinkSnapshot(g,{...delta,seq:5});assert.equal(g.lastSnapshotSeq,4)
  }
  const replay=wire(compactFrame(h,{...original,round:2,seq:1}));assert(replay.walls);
  applyLinkSnapshot(g,wire(replay));applyLinkSnapshot(g,wire(first));assert.equal(g.round,2);assert.equal(walls.length,wallCount)
 }
 assert.equal(linkBadgeLeft([],120),9);
 const pads=[{x:74,y:21,r:32},{x:580,y:18,r:42},{x:25,y:320,r:70}];
 const left=linkBadgeLeft(pads,120);assert(left>106&&left+120<538);
 assert.equal(linkBadgeLeft([{x:80,y:20,r:60},{x:200,y:25,r:65}],145),268);
 const s=link;s.started=true;s.lastSnapshot=100;s.role='guest';state='play';
 assert(watchTraffic(s,860));assert(s.waiting);assert(watchTraffic(s,2900));s.lastSnapshot=2910;
 assert(watchTraffic(s,2920));assert.equal(s.waiting,false);assert.equal(s.stats.stops,1);
 link=mock('host');Object.assign(link,{started:true,connected:true,compatible:true,round:1,lastInput:1000});
 level=1;state='play';coopMode=true;reset();traceBegin();
 const pkt=JSON.stringify(statValues(s));
 handleLinkControl(link,{type:'ping',round:1,at:1,stats:JSON.parse(pkt)});
 traceCapture(true);const stats=recording.metrics.network;assert.equal(stats.guestWaits,1);assert(!JSON.stringify(stats).includes('TEST22'));
 assert.equal(JSON.parse(cloudSnapshot(recording)).record.metrics.network.guestWaits,1);
 assert.equal(watchTraffic(link,14000),false);assert.equal(link,null);assert.equal(state,'ready')
 })()`);
 console.log('PASS 100 stage wire round trips, dropped wall changes, reordering, old rounds, link recovery, timeout and anonymous metrics')
}
const after=stream(target);console.log('new',JSON.stringify(after));
if(before){const base=stream(before);console.log('old',JSON.stringify(base));
 for(let i=0;i<2;i++){const a=after.result[i],b=base.result[i];
  for(const k of ['packets','kills','score','time'])assert.equal(a[k],b[k]);assert(a.bytes<b.bytes*.85);assert(after.stalls[i]<base.stalls[i])
 }}
battle(target);

// Independent game contexts, virtual clock, three separate paths for SQL,
// private push and peer packets. No assumptions about the user's actual RTT.
async function pair(file,{push=true,miss=false,latency=900,ice=1200,pool=false,manual=false,cancel=false,noIce=false}={}){
 let now=0,id=1,room=null,invite=null,connected=false,timers=[],logs=[],clients=[],sockets=[],routes=[],pcs=[],dropped=0;
 const modern=file!==before;
 function later(f,delay=0,interval=0){
  const h={when:now+delay,id:id++,f,interval};timers.push(h);return h
 }
 const clear=h=>{if(h)h.cancel=true};
 async function advance(limit,predicate=()=>false){
  const end=now+limit;
  for(let count=0;count<4000;count++){
   await new Promise(r=>setImmediate(r));
   if(predicate())return true;
   timers=timers.filter(t=>!t.cancel).sort((a,b)=>a.when-b.when||a.id-b.id);
   if(!timers.length||timers[0].when>end){now=end;return predicate()}
   const t=timers.shift();now=t.when;t.f();if(t.interval&&!t.cancel){t.when+=t.interval;timers.push(t)}
  }
  throw Error('timer loop')
 }
 const options=i=>({
  performance:{now:()=>now},Date:class extends Date{static now(){return 1e9+now}},
  setTimeout:later,clearTimeout:clear,setInterval:(f,d)=>later(f,d,d),clearInterval:clear,
  WebSocket:push?class {
   constructor(url){assert(url.startsWith('wss:'));this.readyState=1;later(()=>this.onopen?.(),50)}
   send(data){
    const m=JSON.parse(data);if(m.event==='phx_join'){assert.equal(m.payload.config.private,true);this.topic=m.topic;const list=m.topic.startsWith('realtime:wing:')?routes:sockets;list[i]=this;later(()=>this.onmessage({data:JSON.stringify({topic:this.topic,event:'phx_reply',ref:'1',payload:{status:'ok'}})}),80)}
    else if(m.event==='broadcast'){
     assert.equal(this.topic,'realtime:wing:'+'f'.repeat(32));
     const other=routes[1-i];
     if(other&&!other.closed)later(()=>other.onmessage?.({data}),35)
    }
   }
   close(){this.closed=true;this.readyState=3}
  }:undefined,
  RTCPeerConnection:class {
   constructor(opts){this.warmed=pool&&opts?.iceCandidatePoolSize?now:null;pcs[i]=this;this.handlers={};this.iceGatheringState='new';this.links=[]}
   addEventListener(k,f){this.handlers[k]=f}removeEventListener(k){delete this.handlers[k]}
   createDataChannel(label){const c={label,readyState:'connecting',bufferedAmount:0,close(){this.readyState='closed'}};this.links.push(c);return c}
   async createOffer(){return {type:'offer',sdp:'v=0 offer'}}async createAnswer(){return {type:'answer',sdp:'v=0 answer'}}
   async setLocalDescription(d){
    this.localDescription={...d};this.iceGatheringState='gathering';
    later(()=>{if(!noIce)this.localDescription.sdp+='\r\na=candidate:1 1 udp 1 192.0.2.1 1234 typ srflx';this.iceGatheringState='complete';this.handlers.icecandidate?.();this.handlers.icegatheringstatechange?.();this.onicecandidate?.({candidate:null})},this.warmed==null?ice:Math.max(0,this.warmed+ice-now))
   }
   async setRemoteDescription(d){this.remote=d;if(d.sdp.includes('candidate:'))this.got=true;connect()}
   async addIceCandidate(d){assert(d.candidate.startsWith('candidate:'));this.got=true;connect()}
   close(){this.closed=true}
  },
  fetch:async (_,config)=>{
   const x=JSON.parse(config.body),a=x.action;
   if(modern)assert.equal(config.headers['Content-Type'],'text/plain;charset=UTF-8');
   logs.push([i,a,now]);
   await new Promise(r=>later(r,latency*.6));
   let out={ok:true};
   if(a==='create'||a==='createInvite')room={code:x.room||x.code,offer:x.sdp};
   if(a==='invite'||a==='createInvite'){invite={id:x.invite,name:'Host'};notify(1,{kind:'invite',...invite})}
   if(a==='inbox'||a==='presence')out={players:[],invites:i===1&&invite?[invite]:[]};
   if(a==='accept'||a==='take'){
    assert.equal(x.invite,invite.id);notify(0,{kind:'take',id:invite.id,code:room.code,name:'Guest'});out={room:room.code};invite=null
   }
   if(a==='seen')notify(0,{kind:'seen',id:x.invite,code:room.code});
   if(a==='join'||a==='take'){room.joined=true;out.offer=room.offer}
   if(a==='answer'){room.answer=x.sdp;notify(0,{kind:'answer',sdp:x.sdp,code:room.code})}
   if(a==='offerMore'){room.offer=x.sdp;notify(1,{kind:'offer',sdp:x.sdp,code:room.code})}
   if(a==='bridge'&&noIce&&room?.answer)out={tag:'f'.repeat(32)};
   if(a==='peek')out={offer:room?.offer};
   if(a==='poll')out={joined:!!room?.joined,answer:room?.answer};
   if(a==='close')room=null;
   await new Promise(r=>later(r,latency*.4));
   return {ok:true,json:async()=>out}
  }
 });
 function notify(i,body){
  const s=sockets[i];if(!s||s.closed)return;
  if(miss){dropped++;return}
  later(()=>{if(!s.closed)s.onmessage({data:JSON.stringify({topic:s.topic,event:'broadcast',payload:{event:'squad',payload:body}})})},220)
 }
 function connect(){
  if(connected||!pcs[0]?.got||!pcs[1]?.got)return;
  connected=true;
  later(()=>{
   for(const a of pcs[0].links){
    const b=pcs[1].createDataChannel(a.label);
    for(const [src,dst] of [[a,b],[b,a]])src.send=data=>later(()=>{if(dst.readyState==='open')dst.onmessage?.({data})},35);
    pcs[1].ondatachannel({channel:b});a.readyState=b.readyState='open';a.onopen?.();b.onopen?.()
   }
  },60)
 }
 clients=[game(file,options(0)),game(file,options(1))];
 const [h,g]=clients.map(c=>c.run);
 for(const f of [h,g])f("state='ready';enterOnlineLobby()");
 await advance(4000);
 const request=now;
 if(manual)h("void openLink('host')");
 else h("void inviteOnlinePlayer('1'.repeat(32))");
 const offered=await advance(18000,()=>manual?h('link?.created'):g("!$('onlineInvites').hidden"));
 const inviteMs=now-request;
 assert(offered,'missing invite '+JSON.stringify(logs.slice(-8))+' '+h("$('linkStatus').textContent"));
 if(pool)await advance(500); // allow the same reading time on both versions
 const accept=now;
 if(manual){clients[1].code=h('link.code');g("$('linkCode').value=window.code;void openLink('guest')")}
 else g("$('onlineInvites').children[0].children[1].onclick()");
 if(modern){
  assert(g("link?.role==='guest'&&!link.connected&&$('linkStart').disabled"));
  if(!manual)assert.equal(g('link.peerName'),'Host');
 }
 if(cancel){
  g("$('linkCancel').onclick()");await advance(4000);assert.equal(g('link'),null);assert.equal(g('lobby'),null);
  assert.equal(room,null);console.log('PASS late accept cleaned up after exiting');return
 }
 const ready=await advance(22000,()=>h("link?.compatible&&link?.peerReady")&&g("link?.compatible&&link?.ready"));
 assert(ready,'not ready '+JSON.stringify(logs.slice(-14))+' '+[h("$('linkStatus').textContent"),g("$('linkStatus').textContent")]);
 const readyMs=now-accept;
 console.log(JSON.stringify({modern,push,miss,manual,latency,ice,pool,noIce,inviteMs,readyMs,dropped}));
 if(modern){
  assert(logs.some(z=>z[1]===(manual?'create':'createInvite')));
  assert(logs.some(z=>z[1]===(manual?'join':'take')));
  if(miss)assert(dropped>0);
  assert.equal(h('!!link.viaBridge'),noIce);assert.equal(g('!!link.viaBridge'),noIce);
  if(noIce){
   const old=routes[1];old.close();old.onclose();
   assert(await advance(2900,()=>g("link.channel.readyState==='open'")));assert.notEqual(routes[1],old);
   console.log('PASS bridge rejoin after transport close')
  }
  assert.equal(h("linkPrimaryModel(link).action"),'start');g("$('linkStart').onclick()");await advance(90);assert(h("!link.peerReady"));
  g("$('linkStart').onclick()");await advance(90);assert(h("link.peerReady"));
  h("$('linkStart').onclick()");assert.equal(h("state"),'play');h('linkTick(performance.now())');await advance(90);
  assert.equal(g('state'),'play');g('linkTick(performance.now())');await advance(90);
  assert(h("link.inputSeq>0"));assert.equal(h("link.wallAck"),h("link.wallRev"));
  if(h('typeof requestSync==="function"')){
   if(!noIce){
    const lastIn=h('link.inputSeq'),lastSnap=g('link.lastSnapshotSeq');
    for(const f of [h,g]){
     f("handleLinkControl(link,{type:'resync',round:link.round-1})");
     assert(!f('link.safeUntil>performance.now()'));
     f("link.normal=link.fast;link.fast={bufferedAmount:0,readyState:'open',send(){}}");
    }
    await advance(390);h("linkTick(performance.now())");g("linkTick(performance.now())");await advance(160);
    assert(h('link.safeUntil>performance.now()&&link.inputSeq')>lastIn);
    assert(g('link.safeUntil>performance.now()&&link.lastSnapshotSeq')>lastSnap);
    assert(h('!link.waiting')&&g('!link.waiting'));
    for(const f of [h,g])f('link.fast=link.normal');
    await advance(1900);
    for(const f of [h,g]){
     assert(f('streamFor(link,true)===link.fast'));
     assert(f('link.fast.bufferedAmount=13000;streamFor(link,true)===link.channel'));
     f('link.fast.bufferedAmount=0');
    }
    console.log('PASS fast path silent loss, reliable catch-up, normal path restored, backpressure');
   }else{
    const old=routes.slice(),last=g('link.lastSnapshotSeq');
    // Browser reports OPEN while the old sockets silently lose every packet.
    for(const socket of old)socket.send=()=>{};
    await advance(2000);for(const f of [h,g])f('linkTick(performance.now())');
    assert(await advance(2800,()=>routes[0]!==old[0]&&routes[1]!==old[1]&&[h,g].every(f=>f("link.channel.readyState==='open'"))));
    await advance(200);
    assert(g('link.lastSnapshotSeq')>last);
    assert(h("!link.waiting")&&g("!link.waiting"));
    console.log('PASS stalled bridge recovered while playing');
   }
  }
  g("exitBattle()");await advance(120);
  assert.equal(h("state"),'ready');assert.match(h("$('notice').textContent"),/主动退出/);
  assert.equal(h("recording?.reason||''").includes('通道异常'),false);
  assert(!h('link||lobby')&&!g('link||lobby'));
 }
 return {inviteMs,readyMs}
}
(async()=>{
 const fresh=await pair(target);if(before){
  const old=await pair(before);assert(fresh.inviteMs<old.inviteMs);assert(fresh.readyMs<old.readyMs)
 }
 const warm=await pair(target,{pool:true});assert(warm.readyMs<2000);if(before)await pair(before,{pool:true});
 await pair(target,{miss:true});await pair(target,{push:false});
 await pair(target,{manual:true,latency:220,ice:700});
 await pair(target,{cancel:true});
 await pair(target,{noIce:true,latency:400});
 console.log('PASS dual clients, fast & fallback paths, late ICE, ready toggles, one-tap start, exit')
})().catch(e=>{console.error(e.stack.slice(-1350));process.exitCode=1});

// The watchdog may run without rendering. Check wall time, double steps,
// hidden-tab suspension, gradual detail recovery and frame counters.
function pacing(file,fps,watchdog=true){
 const ctx=game(file);ctx.fps=fps;ctx.watchdog=watchdog;
 return ctx.run(`(()=>{
 let seed=331;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const latest=typeof driveBattle==='function';
 let pulse,packets=0;window.setInterval=(fn,d)=>{if(d===24)pulse=fn;return 1};
 level=1;state='play';coopMode=true;link=mock('host');
 Object.assign(link,{started:true,compatible:true,connected:true,round:1,lastSend:-Infinity,pingAt:1e6});
 link.channel=link.fast={bufferedAmount:0,readyState:'open',send(data){if(JSON.parse(data).type==='snapshot')packets++}};
 reset();const s=link;window.t=0;last=0;
 if(latest)beginLinkClock(s);
 // Use the production loop, isolating the browser's frame scheduling from
 // the cost of Canvas execution in the VM. The full game renders in other tests.
 drawLinkFrame=()=>{};drawLinkBadge=()=>{};traceTick=()=>{};
 for(let i=1;i<=2000;i++){
  window.t=i;s.lastInput=i;
  if(watchdog&&i%24===0&&pulse)pulse();
  if(Math.floor(i*fps/1000)>Math.floor((i-1)*fps/1000))loop(i)
 }
 const elapsed=time,n=packets,light=!!s.light;
 if(latest){
  assert.equal(s.stats.frames,fps*2);assert(Math.abs(time-2)<.0001);
  assert.equal(!!s.light,fps<23);assert.equal(c.width,light?936:1404);
  document.hidden=true;window.t=9000;pulse();assert.equal(time,elapsed);
  document.hidden=false;window.t=9016;s.lastInput=9016;driveBattle(s,9016,true);assert(time-elapsed<=.0161);
  const x=time;window.t=12000;s.lastInput=12000;driveBattle(s,12000,true);assert(time-x<=.08001);
  for(let i=1;i<=430;i++)adaptLinkDraw(s,12000+i*16);
  assert(!s.light);assert.equal(c.width,1404);stopLinkClock(s)
 }
 return {fps,watchdog,elapsed:+elapsed.toFixed(3),packets:n,light}
 })()`)
}
if(game(target).run('typeof driveBattle')==='function'){
 for(const fps of [60,30,20,10]){
  const current=pacing(target,fps),old=before?pacing(before,fps):null;
  console.log('clock',JSON.stringify({old,current}));
  if(old&&fps===60)assert.equal(current.packets,old.packets);
  if(old&&fps<30)assert(current.packets>old.packets)
 }
 pacing(target,20,false);
}
