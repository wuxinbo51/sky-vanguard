// node tests/score166.cjs [campaign.html | mobile-offline/index.html]
// Decode the shipped stereo masters with ffmpeg. Simulate the Web Audio clock, OS
// session API and controls without submitting a score or using the network.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas');
const file=path.resolve(process.argv[2]||'campaign.html');
const html=fs.readFileSync(file,'utf8');
const src=html.split('<script>')[1].split('</script>')[0];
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
 constructor(){this.state='suspended';this.currentTime=0;this.sampleRate=48000;this.destination=node();this.live=new Set();this.pulses=0;contexts++}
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
  const ctx=this;return {...node(),playbackRate:param(),start(t=0,off=0){assert(t>=0&&off>=0);this.startAt=Math.max(t,ctx.currentTime);this.end=this.loop?Infinity:this.startAt+(this.buffer?.duration||.1)-off;ctx.live.add(this)},
   stop(t=0){this.end=t;if(t<=ctx.currentTime)ctx.live.delete(this)}}
 }
 createOscillator(){return {...this.createBufferSource(),frequency:param()}}
 advance(s){this.currentTime+=s;now+=1000*s;for(const n of [...this.live])if(this.currentTime>=n.end){this.live.delete(n);n.onended?.()}}
 async suspend(){this.pulses++;this.state='suspended';this.onstatechange?.()}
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
ctx.window=ctx;ctx.wallAdvance=ms=>{now+=ms};
ctx.atob=atob;
const bankFile=html.match(/<script async src="([^"]*effects167[.]js)"><[/]script>/)[1];
vm.runInNewContext(fs.readFileSync(path.join(path.dirname(file),bankFile),'utf8'),ctx);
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
 // A context may report "running" while the render clock is frozen. Probe at
 // the real startup interval and avoid making a new graph on a transient fault.
 const checkAudio=async(count,frozen=false)=>{
  for(let i=0;i<count;i++){
   if(frozen)wallAdvance(200);else ac.advance(.2);
   audioWatch();await tick()
  }
 };
 const stalls=()=>recording?.metrics.counts.audio_stalled||0;
 const initialCtx=ac,startedAt=performance.now(),probeCue=musicSource;
 meter={getFloatTimeDomainData(b){b.fill(.001)}};
 probe=new Float32Array(1024);resetProbe();
 await checkAudio(2,true);assert.equal(stalls(),0);
 await checkAudio(1,true);assert.equal(performance.now()-startedAt,600);
 assert.equal(stalls(),1);assert.equal(ac.pulses,1);assert.equal(ac,initialCtx);
 assert.equal(musicSource,probeCue);assert(!repairPending);
 await checkAudio(8);assert.equal(ac.pulses,1);assert(!softTried);
 assert.equal(recording.metrics.counts.audio_probe_ok,1);
 // A quiet beat is not a failed startup. After sustained silence, use a single
 // pulse; only a persistent failure can request replacement on a new gesture.
 let quiet=true;
 meter={getFloatTimeDomainData(b){b.fill(quiet?0:.0008)}};
 resetProbe();await checkAudio(3);quiet=false;await checkAudio(1);
 assert.equal(ac.pulses,1);quiet=true;await checkAudio(4);
 assert.equal(ac.pulses,2);assert.equal(recording.metrics.counts.audio_signal_flat,1);
 await checkAudio(8);assert(repairPending);assert.equal(ac,initialCtx);
 tapAudio();await settle();assert(ac!==initialCtx);assert.equal(initialCtx.state,'closed');
 assert.equal(recording.metrics.counts.audio_reconnect,1);assert.equal(scoreVoices.size,1);
 await checkAudio(5);assert.equal(repairCount,0);playing('flight');
 const freshCtx=ac;
 // The byte analyser fallback must ignore intentional silence, pauses and
 // muted/hidden tabs. A rejected suspend must leave the gesture path intact.
 meter={getByteTimeDomainData(b){b.fill(128)}};probe=new Uint8Array(1024);
 $('music').onclick();await checkAudio(7);assert.equal(ac.pulses,0);assert(!musicSource);
 $('music').onclick();await settle();pause();await checkAudio(8,true);
 assert.equal(ac.pulses,0);pause();visibility(true);await checkAudio(8,true);
 assert.equal(ac.pulses,0);visibility(false);pause();await settle();
 ac.suspend=async()=>{throw Error('rejected')};resetProbe();await checkAudio(13);
 assert(repairPending);assert.equal(ac,freshCtx);tapAudio();await settle();
 assert.notEqual(ac,freshCtx);assert.equal(scoreVoices.size,1);
 assert.equal(navigator.audioSession.type,'ambient');
 await checkAudio(5);assert.equal(repairCount,0);
 console.log('Frozen clock, silent meter, soft recovery, gesture fallback and muted/hidden states OK');
 warmScore();await settle();assert(cueCache.has('gold')&&cueCache.has('silver'));
 for(let i=0;i<20;i++){sfx('shot');ac.advance(.09);if(i%5===0)sfx('kill')}
 battleAlarm();assert(musicBus.gain.events.some(e=>Math.abs(e.value-MUSIC_GAIN*.56)<1e-6));playing('flight');
 // The deeper warning survives a volley. Ducking recovers without a frame timer.
 const levels=()=>musicBus.gain.events.filter(e=>e.at>=ac.currentTime).map(e=>e.value/MUSIC_GAIN);
 const minimum=()=>Math.min(...levels());
 const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b);
 ac.advance(.07);sfx('shot');sfx('hit');sfx('kill');
 close(minimum(),.56);close(levels().at(-1),1);
 ac.advance(2);sfx('shot');sfx('kill');sfx('hit');
 close(minimum(),10**(-2.5/20));close(levels().at(-1),1);
 for(let i=0;i<50;i++){
  ac.advance(.09);sfx('shot');sfx('hit');
  close(minimum(),10**(-2.5/20));close(levels().at(-1),1)
 }
 assert(musicDips.length<16);
 ac.advance(2);sfx('allyKill');assert.equal(levels().length,0);
 sfx('armor');close(minimum(),.56);close(levels().at(-1),1);
 console.log('Overlapping fire, hit, kill, ally and warning music levels OK');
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
 medalMusic(true,true);playing('laurels',true);ac.advance(3);assert(!musicSource);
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
 assert(cueCache.has('laurels'));
 const result={...two,state:'win',kills:two.N,aceDown:true,foes:[],finalHit:[144,80,1.57,12,0],seq:two.seq+1};
 applyLinkSnapshot(link,result);playing('laurels');assert(salute.crowned&&salute.shot);
 const fanfare=musicSource;applyLinkSnapshot(link,{...result,seq:result.seq+1});assert.equal(fanfare,musicSource);
 ac.advance(2.9);assert(!musicSource);
 assert(requests.every(s=>s.includes('audio/sky166/')));
 console.log('Co-op host/guest transitions, duplicate snapshots, focus and single medal OK');
 // Exercise the shipped PCM, not the fallback oscillators.
 const kinds=()=>[...fxVoices].map(v=>v.kind).sort().join(',');
 const expectFX=(want,fn)=>{ac.advance(1);fn();assert.equal(kinds(),want)};
 assert.equal(TRACE_VERSION,'0.18.10');
 const bank=window.skyFx167;
 assert.equal(Object.keys(bank).length,12);assert.equal(bank.shot.length,16);
 assert.equal(MUSIC_GAIN,.32);assert.equal(audioBus.gain.value,.82);
 const extra={shot:6.5,hit:7.5,shield:3,break:6.5,intercept:6.5,base:1.5,
  kill:1.5,dash:2,pickup:1.5,heal:1.5,repair:1.5};
 for(const [kind,variants] of Object.entries(bank)){
  const seen=new Set();
  for(let i=0;i<variants.length;i++){
   expectFX(kind,()=>assert(sfx(kind)));
   const [{src,gain,blast}]=fxVoices;
   assert.equal(src.target,gain);assert.equal(gain.target,blast||audioBus);
   assert.equal(!!blast,kind==='kill');if(blast)assert.equal(blast.target,audioBus);
   assert(Math.abs(20*Math.log10(gain.gain.value)+2.7-(extra[kind]||0))<1e-6);
   assert.equal(src.buffer.sampleRate,32000);
   assert(src.buffer.duration>.09&&src.buffer.duration<.7);
   assert(!seen.has(src.buffer));seen.add(src.buffer);
   for(let ch=0;ch<src.buffer.numberOfChannels;ch++){
    const samples=src.buffer.getChannelData(ch);
    assert(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
    assert(samples.some(x=>Math.abs(x)>.025))
   }
  }
 }
 ac.advance(1);assert.equal(fxVoices.size,0);assert.equal(fxBuffers.size,31);
 // Compare isolated taps with sustained fire and verify escalation without more voices.
 const newest=()=>[...fxVoices].at(-1);
 const trimDB=v=>20*Math.log10(v.gain.gain.value)+2.7;
 const nearDB=(v,db)=>assert(Math.abs(trimDB(v)-db)<1e-6);
 const pitch=[];
 for(let tier=0;tier<=3;tier++){
  p.tier=tier;expectFX('shot',()=>sfx('shot'));nearDB(newest(),6.5);
  pitch.push(newest().src.playbackRate.value);
  ac.advance(.19);sfx('shot');nearDB(newest(),5);assert.equal(kinds(),'shot')
 }
 assert(pitch[0]===1&&pitch[0]>pitch[1]&&pitch[1]>pitch[2]&&pitch[2]>pitch[3]);
 p.tier=0;
 expectFX('kill',()=>sfx('kill'));const mainKill=newest();nearDB(mainKill,1.5);
 expectFX('allyKill',()=>sfx('allyKill'));const teamKill=newest();nearDB(teamKill,-2.5);
 assert(teamKill.start>ac.currentTime&&teamKill.start-ac.currentTime<.030);
 for(const v of [mainKill,teamKill]){
  const e=v.gain.gain.events[0];assert(e.at>v.start&&e.at<v.start+.1);
  assert(e.value<v.gain.gain.value*.5)
 }
 expectFX('kill',()=>{sfx('allyKill');sfx('kill')});
 expectFX('kill',()=>{sfx('kill');sfx('allyKill')});
 expectFX('base,shot',()=>{sfx('base');sfx('shot')});nearDB(newest(),3.5);
 ac.advance(1);sfx('shot');nearDB(newest(),6.5);ac.advance(1);
 const blastPeak=(v,db)=>{
  const curve=v.blast.gain.events;
  close(20*Math.log10(curve.at(-2).value),db);
  close(curve.at(-2).at-v.start,.095);
  close(curve.at(-1).at-v.start,.135);close(curve.at(-1).value,1);
  close(v.gain.gain.events[0].value/v.gain.gain.value,.45)
 };
 blastPeak(mainKill,1.5);assert(!teamKill.blast);
 for(const dt of [0,.045,.079,.08,.081,.19]){
  for(const first of ['shot','kill']){
   ac.advance(1);sfx(first);ac.advance(dt);sfx(first==='kill'?'shot':'kill');
   const v=[...fxVoices].find(v=>v.kind==='kill');
   blastPeak(v,dt<.08?3:1.5);
   if(dt===0)close(20*Math.log10(v.blast.gain.events[0].value),3)
  }
 }
 ac.advance(1);assert.equal(pendingBlasts.size,0);
 sfx('base');sfx('shot');sfx('kill');nearDB(newest(),-1.5);blastPeak(newest(),3);
 console.log('Personal explosion attack, 80 ms window in both orders, release and warning headroom OK');
 console.log('Tap, sustained fire, 4 tiers, assist priority, shortened tails and alert space OK');
 const pathCount=requests.length;
 for(let i=0;i<100;i++){
  for(const k of ['shot','kill','allyKill','hit','break','intercept','pickup'])sfx(k);
  ac.advance(.04);assert(fxVoices.size<=12)
 }
 ac.advance(1);assert.equal(fxVoices.size,0);assert.equal(fxBuffers.size,31);
 assert.equal(requests.length,pathCount);
 delete window.skyFx167;
 const beforeFallback=ac.live.size;sfx('kill');assert.equal(pendingBlasts.size,1);
 const [fallback]=pendingBlasts.keys();sfx('shot');assert(ac.live.size>beforeFallback);
 close(20*Math.log10(fallback.gain.events[0].value),3);assert.equal(pendingBlasts.size,0);
 window.skyFx167=bank;expectFX('shot',()=>sfx('shot'));
 console.log('All 31 PCM takes, gain trims, voice limit, buffer reuse and offline fallback OK');
 link=null;level=1;state='play';coopMode=false;reset();clearTouch();spawnCD=999;
 const savedProgress=localStorage.getItem(CAMPAIGN_KEY);
 $('music').onclick();assert(!musicOn&&!musicSource);
 expectFX('shot',()=>shoot(p,'player'));
 shots=[];walls=[];foes=[];time=1;
 const pellet=(team,x,y,vx)=>({team,x,y,vx,vy:0,alt:0,r:4,life:2,bounce:0});
 expectFX('intercept',()=>{
  shots=[pellet('enemy',175,98,-210),pellet('player',160,98,475)];
  interceptShots(.016);assert.equal(shots.length,0)
 });
 spawn(177);const target=foes[0];Object.assign(target,{x:177,y:110,shield:2,hp:2,cd:99,frozen:10});
 const attack=()=>{shots=[pellet('player',target.x-7,target.y,475)];step(.016)};
 for(const k of ['shield','break','hit','kill'])expectFX(k,attack);
 assert.equal(kills,1);
 expectFX('pickup',()=>{loot=[{x:p.x,y:p.y,life:1,value:1}];step(.016)});
 const pickRates=[];
 for(let i=0;i<3;i++){const v=[...fxVoices].at(-1);pickRates.push(v.src.playbackRate.value);ac.advance(.11);pickupSound(p)}
 assert(pickRates[0]===1&&pickRates[1]>1&&pickRates[2]>pickRates[1]);
 expectFX('dash',()=>dash());expectFX('',()=>dash());
 p.boost=0;expectFX('flight',()=>toggle());assert.equal(p.alt,1);toggle();
 p.inv=0;p.hp=2;p.energy=0;
 expectFX('armor',()=>{shots=[pellet('enemy',p.x,p.y,0)];step(.016)});assert.equal(p.hp,1);
 base.hp=3;base.shield=0;expectFX('base',()=>baseHit('enemy'));assert.equal(base.hp,2);
 expectFX('',()=>remindDanger());
 expectFX('armor',()=>{time+=4;remindDanger()});
 expectFX('base',()=>{time+=4;remindDanger()});
 expectFX('',()=>healPlane());p.energy=12;expectFX('heal',()=>healPlane());assert.equal(p.hp,3);
 p.x=base.x+51;p.y=base.y;expectFX('repair',()=>repair());assert.equal(base.hp,3);
 expectFX('',()=>{time+=4;remindDanger()});
 expectFX('kill',()=>{sfx('kill');sfx('kill')});
 pause();assert.equal(kinds(),'');pause();sfx('base');visibility(true);assert.equal(kinds(),'');
 sfx('hit');assert.equal(kinds(),'');visibility(false);pause();
 $('sound').onclick();assert(!sound);expectFX('',()=>sfx('hit'));
 $('sound').onclick();await settle();assert(sound);assert.equal(kinds(),'hit,shot');
 assert.equal(localStorage.getItem(CAMPAIGN_KEY),savedProgress);
 console.log('Actual bullets, shields, explosions, warnings, skills, energy, mute, focus and save OK');
 coopMode=true;reset();state='play';clearTouch();spawnCD=999;walls=[];
 for(const [team,kind] of [['ally','allyKill'],['turret','allyKill'],['player','kill']]){
  assert(spawn(144));expectFX(kind,()=>kill(foes[0],team))
 }
 link=mock('host');Object.assign(link,{started:true,connected:true,round:1});coopMode=true;
 reset();state='play';clearTouch();spawnCD=999;walls=[];
 const open=snap();
 link.actions.push('dash');updateRemotePilot(.016);const boosted=snap();
 assert(boosted.guest.boost>0);
 ally.hp=1;base.hp=2;time+=1;interceptCount=1;pickupSound(ally);
 registerHit({team:'player',remote:true},{x:240,y:95,r:14},'break');const hurt=snap();
 time+=1;ally.hp=3;base.hp=3;const fixed=snap();
 time+=1;kills++;registerHit({team:'player',remote:true},{x:241,y:96,r:14},'kill');const down=snap();
 const repeat=snap();
 spawn(177);expectFX('allyKill',()=>kill(foes[0],'player',true));
 const mate=snap();
 link=mock('guest');link.connected=true;state='ready';
 expectFX('',()=>applyLinkSnapshot(link,open));
 expectFX('dash',()=>applyLinkSnapshot(link,boosted));
 expectFX('armor,base,break,intercept,pickup',()=>applyLinkSnapshot(link,hurt));
 const alarmStart=k=>[...fxVoices].find(v=>v.kind===k).src.startAt;
 assert(alarmStart('base')-alarmStart('armor')>.3);
 expectFX('',()=>applyLinkSnapshot(link,hurt));
 expectFX('heal,repair',()=>applyLinkSnapshot(link,fixed));
 expectFX('kill',()=>applyLinkSnapshot(link,down));
 expectFX('',()=>applyLinkSnapshot(link,repeat));
 expectFX('allyKill',()=>applyLinkSnapshot(link,mate));
 expectFX('',()=>applyLinkSnapshot(link,mate));
 expectFX('',()=>applyLinkSnapshot(link,hurt));
 console.log('Host and guest skills, alarms, simultaneous hits, stale and duplicate packets OK');
})()
`;
vm.runInNewContext(src.slice(0,src.indexOf('reset();cloudInit()'))+'const mock=(role,code="TEST22")=>('+session+');'+checks+'})();',ctx)
 .catch(e=>{console.error(e);process.exitCode=1});
