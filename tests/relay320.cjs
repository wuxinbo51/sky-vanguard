// Two real browser WebSockets, loopback only. Test double for the private
// broadcast service. Requires Python 3 with websockets 14+ and Playwright.
const {spawn}=require('node:child_process');
const server=spawn('python',['-u','-c',`
import asyncio, json, websockets
peers=set()
async def handle(ws):
 peers.add(ws)
 try:
  async for data in ws:
   m=json.loads(data)
   if m['event']=='phx_join':
    await ws.send(json.dumps(dict(topic=m['topic'],event='phx_reply',ref='1',payload=dict(status='ok'))))
   elif m['event']=='broadcast':
    for peer in peers.copy():
     if peer!=ws:
      try: await peer.send(data)
      except websockets.ConnectionClosed: pass
 except websockets.ConnectionClosed: pass
 finally: peers.discard(ws)
async def main():
 async with websockets.serve(handle,'127.0.0.1',0) as srv:
  print(srv.sockets[0].getsockname()[1])
  await asyncio.Future()
asyncio.run(main())
`],{stdio:['ignore','pipe','inherit']});
const port=new Promise((resolve,reject)=>{
 server.once('error',reject);server.once('exit',()=>reject(Error('local test relay unavailable')));
 server.stdout.once('data',s=>resolve(Number(s)))
});
const {load,file}=require('./android189.cjs'),{chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(file,'utf8');
const session=source.match(/const session=({role,code,token:randomHex.*?});/)[1];
const makeHTML=n=>source.replace("if(!joined||!dispatch('frame',data))","if(window.hold&&!s.rejoined)return;if(!joined||!dispatch('frame',data))").replace(/const LINK_PUSH_URL='[^']*';/,"const LINK_PUSH_URL='ws://127.0.0.1:"+n+"';")
 .replace('async function signalLink(session,action,sdp){',"async function signalLink(session,action,sdp){return {tag:'f'.repeat(32)};").replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();').replace('function loop(t){',()=>`
window.pairLab={
 create(role){
  const code='QTEST2';
  const s=link=${session};
  s.began=performance.now();setLinkPanel(true);
  s.created=s.remoteSet=s.cleaned=true;s.pc={close(){}};
  return openBridge(s)
 },
 ok(){return link?.compatible&&link.viaBridge&&link.channel?.readyState==='open'},
 start(){ $('linkStart').click() },
 data(){return {state,input:link?.inputSeq,seq:link?.lastSnapshotSeq,path:link?.channel?.readyState,online:!!link,rejoin:!!link?.rejoined,waiting:!!link?.waiting,tip:$('linkStatus').textContent}},
 drop(){window.hold=true},
 end(){kills=N;score=12901;finish(true,'协作演练')},
 quit(){exitBattle()}
};
function loop(t){`);
(async()=>{
 const html=makeHTML(await port);
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-accelerated-2d-canvas','--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 try{
  const pair=await Promise.all(['appleApp','androidApp'].map(mode=>load(b,mode,file,{html,init:()=>{}})));
  const [a,z]=pair.map(o=>o.p);
  const both=async f=>Promise.all([a,z].map((p,i)=>f(p,i)));
  await both(async(p,i)=>{p.on('pageerror',e=>console.error(e.message));await p.setViewportSize({width:740,height:360});await p.evaluate(role=>pairLab.create(role),i?'guest':'host')});
  await both(p=>p.waitForFunction(()=>pairLab.ok()));
  const data=()=>both(p=>p.evaluate(()=>pairLab.data()));
  const tips=await data();assert(tips.every(x=>x.tip.includes('建议分工')));assert.notEqual(tips[0].tip,tips[1].tip);
  await a.evaluate(()=>pairLab.start());
  await z.waitForFunction(()=>pairLab.data().seq>=5);
  const [host,guest]=await data();assert(host.input>0);
  await both(p=>p.evaluate(()=>pairLab.drop()));
  await both(p=>p.waitForFunction(()=>{const s=pairLab.data();return s.rejoin&&!s.waiting&&s.path==='open'}));
  await z.waitForFunction(old=>pairLab.data().seq>=old+6,guest.seq);
  const [next,last]=await data();assert(next.input>host.input);assert.equal(last.state,'play');
  console.log('PASS two browser WebSockets, silent loss, automatic rejoin and continued play',host.input,next.input,guest.seq,last.seq);
  await a.evaluate(()=>pairLab.end());
  await z.waitForFunction(()=>pairLab.data().state==='win');
  await both(async p=>{
   const result=await p.evaluate(()=>JSON.parse(localStorage.getItem('sky-vanguard.operations.v1')));
   assert.equal(result.flights[0].links,1);assert.equal(result.flights[0].wins,1);assert.equal(result.stars,0)
  });
  await z.evaluate(()=>pairLab.quit());
  await both(p=>p.waitForFunction(()=>!pairLab.data().online));
  console.log('PASS both careers credited once, daily and team separate, both peers disconnected');
  for(const o of pair)await o.close()
 }finally{await b.close()}
})().finally(()=>server.kill()).catch(e=>{console.error(e);process.exitCode=1})
