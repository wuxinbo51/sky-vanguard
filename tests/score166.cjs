// node tests/score166.cjs [campaign.html | mobile-offline/index.html]
// Decode the shipped stereo masters with ffmpeg. Simulate the Web Audio clock, OS
// session API and controls without submitting a score or using the network.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas');
const file=path.resolve(process.argv[2]||'campaign.html');
const src=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0];
const session=src.match(/const session=({role,code,token:randomHex.*?});/)[1].replace("randomHex()","'test'");
const noop=()=>{},els={},saved=new Map(),requests=[],listeners={};
const el=id=>els[id]??=new Proxy({style:{setProperty:noop,removeProperty:noop},dataset:{},
 classList:{add:noop,toggle:noop,remove:noop,contains:()=>false},
 querySelector:el,querySelectorAll:()=>[],getBoundingClientRect:()=>({width:936,height:432,x:0,y:0}),hidden:true,value:'',innerHTML:'',
 setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}
},{get:(a,k)=>a[k]??noop});
for(const [key,w,h] of [['canvas',1404,648],['horizon',1404,648],['salute',1,1]]){
 els['#s21'+key]=Object.assign(createCanvas(w,h),{style:{},focus:noop,addEventListener:noop,setAttribute:noop})
}
const param=()=>({value:1,events:[],cancelScheduledValues(t){this.events=this.events.filter(e=>e.at<t)},
 setValueAtTime(value,at){this.events.push({value,at})},exponentialRampToValueAtTime(value,at){this.events.push({value,at})},
 linearRampToValueAtTime(value,at){this.events.push({value,at})},setTargetAtTime(value,at){this.events.push({value,at})}});
const node=()=>({connect(other){this.target=other;return other},disconnect(){this.target=null}});
let fail=false,slow=false,release,contexts=0,now=0;
class Context {
 constructor(){this.state='suspended';this.currentTime=0;this.sampleRate=48000;this.destination=node();this.live=new Set();contexts++}
 createGain(){return {...node(),gain:param()}}
 createDynamicsCompressor(){return {...node(),threshold:param(),attack:param(),release:param(),ratio:param()}}
 createBiquadFilter(){return {...node(),frequency:param()}}
 createBuffer(n,len,sr){const data=Array.from({length:n},()=>new Float32Array(len));
 return {getChannelData:i=>data[i],sampleRate:sr,numberOfChannels:n,duration:len/sr}}
 async decodeAudioData(raw){
  const stereo=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-ac','2','-ar','32000','-f','f32le','pipe:1'],{input:Buffer.from(raw),maxBuffer:25e6});
  const samples=new Float32Array(stereo.buffer,stereo.byteOffset,stereo.length/4);
  const decoded=this.createBuffer(2,samples.length/2,32000);
  for(let c=0;c<2;c++){const mono=decoded.getChannelData(c);for(let i=0;i<mono.length;i++)mono[i]=samples[2*i+c]}
  return decoded
 }
 createBufferSource(){
  const ctx=this;return {...node(),start(t=0,off=0){assert(t>=0&&off>=0);this.startAt=Math.max(t,ctx.currentTime);this.end=this.loop?Infinity:this.startAt+(this.buffer?.duration||.1)-off;ctx.live.add(this)},
   stop(t=0){this.end=t;if(t<=ctx.currentTime)ctx.live.delete(this)}}
 }
 createOscillator(){return {...this.createBufferSource(),frequency:param()}}
 advance(s){this.currentTime+=s;now+=1000*s;for(const n of [...this.live])if(this.currentTime>=n.end){this.live.delete(n);n.onended?.()}}
 async close(){this.state='closed';this.live.clear()}
 async resume(){this.state='running';this.onstatechange?.()}
}
const ctx={assert,console,URL,URLSearchParams,location:new URL('https://local.invalid/'),performance:{now:()=>now},navigator:{userAgent:'iPhone',audioSession:{type:'auto'}},
 localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},AudioContext:Context,AbortController,
 document:{hidden:false,body:el('body'),createElement:id=>id==='canvas'?createCanvas(1,1):el(id),querySelector:el,getElementById:el,addEventListener:(name,fn)=>{(listeners[name]??=[]).push(fn)},querySelectorAll:()=>[]},
 setTimeout:noop,setInterval:noop,addEventListener:noop,requestAnimationFrame:noop,clearTimeout:noop,clearInterval:noop,innerWidth:936,innerHeight:432,
 matchMedia:()=>({matches:false,addEventListener:noop}),Image:class extends Image{set src(s){super.src=fs.readFileSync(path.join(path.dirname(file),s))}},
 async fetch(rel){
  const target=path.resolve(path.dirname(file),rel);
  assert(target.startsWith(path.resolve('audio/sky166')+path.sep),target);
  requests.push(rel);
  if(fail)throw Error('offline');
  if(slow)await new Promise(done=>{release=done});
  const bytes=fs.readFileSync(target);
  return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)}
 },
 offline(v){fail=v},delay(v){slow=v;if(!v)release?.()},tick:()=>new Promise(r=>setImmediate(r)),requests,
 visibility(hide){ctx.document.hidden=hide;listeners.visibilitychange.forEach(fn=>fn())}
};
ctx.window=ctx;
const checks=String.raw`
return (async()=>{
 cloudEnabled=false;reset();campaignMenu();
 assert(sound&&musicOn&&!musicSource&&!ac);assert(!mediaOutput.hidden);
 const settle=async()=>{for(let i=0;i<8&&cuePending.size;i++)await tick();await tick()};
 const playing=(key,lite=false)=>{
  assert.equal(musicSource?.cue,key);assert.equal(musicSource.lite,lite);
  const {src,gain}=musicSource;
  assert.equal(src.target,gain);assert.equal(gain.target,musicBus);
  assert.equal(musicBus.target.target,ac.destination);
  assert.equal(src.loop,longCue(key));assert(src.buffer.duration>1);
  if(!lite){assert.equal(src.buffer.numberOfChannels,2);assert(Math.abs(src.buffer.duration-cueLengths[key])<.18)}
  const a=src.buffer.getChannelData(0);
  let energy=0,peak=0;for(const x of a){energy+=x*x;peak=Math.max(peak,Math.abs(x))}
  assert(Math.sqrt(energy/a.length)>.055&&peak<=1,key+' level '+peak);
  assert(musicSource.offset>=0&&musicSource.offset<src.buffer.duration)
 };
 audioGesture({target:$('gear')});await settle();assert.equal(navigator.audioSession.type,'ambient');
 playing('hangar');assert(mediaOutput['aria-checked']!=='true');
 mediaOutput.onclick();assert.equal(navigator.audioSession.type,'playback');mediaOutput.onclick();assert.equal(navigator.audioSession.type,'ambient');
 showHangar('prefs');$('music').onclick();assert(!musicOn&&!musicSource&&!scoreVoices.size);
 $('music').onclick();playing('hangar');ac.advance(1);warmScore();await settle();assert(cueCache.has('flight'));
 showHangar('flight');startMode(false);assert.equal(state,'play');assert(!coopMode);playing('flight');
 ac.advance(2);assert.equal(scoreVoices.size,1);
 warmScore();await settle();assert(cueCache.has('gold')&&cueCache.has('silver'));
 for(let i=0;i<20;i++){sfx('shot');ac.advance(.09);if(i%5===0)sfx('kill')}
 battleAlarm();assert(musicBus.gain.events.some(e=>e.value===MUSIC_GAIN*.56));playing('flight');
 const off=positionOf(musicSource);pause();assert(!musicSource&&!scoreVoices.size);ac.advance(2);pause();playing('flight');assert(Math.abs(positionOf(musicSource)-off)<.01);
 visibility(true);assert.equal(state,'paused');assert(!musicSource);visibility(false);assert(!musicSource);pause();playing('flight');
 const old=ac;ac.state='interrupted';ac.onstatechange();assert(!musicSource);wakeAudio();await settle();assert(ac===old);playing('flight');
 $('sound').onclick();assert(!sound&&!musicSource&&!scoreVoices.size&&audioBus.gain.value===0);
 tapAudio();assert(!sound&&!musicSource);$('sound').onclick();await settle();assert(sound&&old.state==='closed');playing('flight');
 kills=Math.ceil(.25*N);warmScore();await settle();assert(cueCache.has('summit'));
 ac.advance(.33);city.apex=true;syncMusic();playing('summit');assert(musicSource.start-ac.currentTime<=.469);
 ac.advance(1.75);assert.equal(scoreVoices.size,1);ac.advance(130);playing('summit');
 const senior=musicSource;syncMusic();assert.equal(senior,musicSource);
 finish(true,'');playing('gold');ac.advance(2.5);assert(!musicSource);tapAudio();assert(!musicSource);clearDebrief();
 campaignMenu();await settle();playing('hangar');
 level=5;startMode(true);await settle();assert(coopMode);playing('flight');
 kills=Math.ceil(N/2);syncMusic();await settle();playing('summit');warmScore();await settle();
 foes=[{ace:true,hp:8,acePhase:1}];syncMusic();await settle();playing('ace');warmScore();await settle();
 foes[0].acePhase=2;syncMusic();await settle();playing('storm');ac.advance(1.5);
 assert([...cueCache.keys()].filter(longCue).length<=2);assert.equal(scoreVoices.size,1);
 finish(false,'能源基地被摧毁');playing('silver');ac.advance(2.6);assert(!musicSource);clearDebrief();
 console.log('Stereo levels, hall, solo, AI, fire, alerts, pause, hidden, interrupt, mute, apex, two boss phases and two medals OK');
 campaignMenu();await settle();stopMusic(true);cueCache.clear();cueBytes.clear();offline(true);
 level=1;startMode(false);await settle();playing('flight',true);
 for(const key of Object.keys(cueLengths)){const b=sketch(key);assert(b.getChannelData(0).some(x=>Math.abs(x)>.05));assert.equal(b,sketch(key))}
 offline(false);ac.advance(16);syncMusic();await settle();playing('flight');ac.advance(1);assert.equal(scoreVoices.size,1);
 cueBytes.clear();cueCache.clear();delay(true);kills=N-1;syncMusic();await tick();playing('summit',true);
 $('music').onclick();delay(false);await settle();assert(!musicSource&&!scoreVoices.size);
 $('music').onclick();await settle();playing('summit');
 const was=ac;ac.state='closed';tapAudio();await settle();assert(ac!==was);playing('summit');
 console.log('Offline, delayed downloads, recovery, music switch and closed context OK');
 level=5;coopMode=true;link=mock('host');Object.assign(link,{started:true,connected:true,round:1});reset();state='play';syncMusic();await settle();
 const snap=()=>JSON.parse(JSON.stringify(linkSnapshot()));
 spawn(144);foes[0].ace=true;foes[0].acePhase=1;const one=snap();foes[0].acePhase=2;const two=snap();
 link=mock('guest');link.connected=true;state='ready';applyLinkSnapshot(link,one);syncMusic();await settle();playing('ace');
 const keep=musicSource;applyLinkSnapshot(link,one);syncMusic();assert.equal(keep,musicSource);
 applyLinkSnapshot(link,two);syncMusic();await settle();playing('storm');visibility(true);assert.equal(state,'play');assert(!musicSource);
 visibility(false);await settle();playing('storm');warmScore();await settle();
 const result={...two,state:'win',seq:two.seq+1};applyLinkSnapshot(link,result);playing('gold');
 const fanfare=musicSource;applyLinkSnapshot(link,{...result,seq:result.seq+1});assert.equal(fanfare,musicSource);
 assert(requests.every(s=>s.includes('audio/sky166/')));
 console.log('Co-op host/guest transitions, duplicate snapshots, focus and single medal OK');
})()
`;
vm.runInNewContext(src.slice(0,src.indexOf('reset();cloudInit()'))+'const mock=(role,code="TEST22")=>('+session+');'+checks+'})();',ctx)
 .catch(e=>{console.error(e);process.exitCode=1});
