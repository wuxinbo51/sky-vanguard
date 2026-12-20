// Capture individual Web Audio sample voices for a reproducible mix study.
// The host renders at the bank's native sample rate before the master compressor.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '../..');
const shots = [.32,.57,.82,1.07,1.32,1.57,1.82,2.07,2.32,4.07,4.32,7.01,7.26,7.51,7.76,8.01];
const sequence = [
  ...shots.map(t => [t,'shot']),
  [.75,'hit'],[1.21,'kill'],[1.72,'shield'],[1.97,'break'],[2.43,'allyKill'],
  [2.83,'pickup'],[3.36,'dash'],[4.54,'intercept'],[5,'armor'],[6.32,'heal'],
  [7.39,'hit'],[7.83,'hit'],[8.2,'kill'],[8.67,'pickup'],[9.5,'base'],[10.72,'repair']
].sort((a,b) => a[0]-b[0]);

function render(entry) {
  const file = path.join(root, entry);
  const html = fs.readFileSync(file, 'utf8');
  const bankFile = html.match(/<script async src="([^"]*effects\d+\.js)"/)[1];
  const bank = fs.readFileSync(path.join(path.dirname(file),bankFile), 'utf8');
  const code = html.split('<script>')[1].split('</script>')[0];
  const version = code.match(/TRACE_VERSION='([^']+)'/)[1];
  const bus = {gain: {value: Number(code.match(/effects.gain.value=([.\d]+)/)[1])}};
  const music = Number(code.match(/const MUSIC_GAIN=([.\d]+)/)[1]);
  const samples = [], active = new Set(), ducks = [];
  function automation(){
    const events=[];
    return {value:1,events,
      cancelScheduledValues(t){while(events.length&&events.at(-1)[0]>=t)events.pop()},
      setValueAtTime(v,t){events.push([t,v])},
      linearRampToValueAtTime(v,t){events.push([t,v])},
      exponentialRampToValueAtTime(v,t){events.push([t,v])},
      setTargetAtTime(value,start,tau){
        assert(!this.tail);this.tail={value,start,tau};
      }
    };
  }
  const musicBus={gain:automation()};
  const ac = {
    currentTime:0, state:'running',
    createBuffer(channels,frames,rate) {
      assert.equal(rate,32000);
      const data = Array.from({length:channels},()=>new Float32Array(frames));
      return {data,getChannelData:i=>data[i]};
    },
    createGain() {
      return {
        gain:automation(),
        connect(other) { this.bus=other }, disconnect(){}
      };
    },
    createBufferSource() {
      return {
        playbackRate:{value:1},connect(amp){this.amp=amp},disconnect(){},
        stop(){throw Error('Sequence unexpectedly exhausted the voice budget')},
        start(at) {
          const kind=sequence[samples.length][1];
          const stage=kind==='kill'?this.amp.bus:null;
          assert.equal(stage?stage.bus:this.amp.bus,bus);
          // Keep a reference until all same-frame shots have been processed.
          const boost=stage?.gain.events;
          const {data}=this.buffer, gain=this.amp.gain, speed=this.playbackRate.value;
          const n=Math.ceil(data[0].length/speed), pcm=new Float32Array(n*2);
          for(let i=0;i<n;i++){
            const t=at+i/32000, pos=i*speed, j=Math.floor(pos), f=pos-j;
            let a=gain.value;
            const tail=gain.tail;
            if(tail&&t>=tail.start)a=tail.value+(a-tail.value)*Math.exp((tail.start-t)/tail.tau);
            for(let c=0;c<2;c++){
              const x=data[c]||data[0];
              pcm[2*i+c]=((1-f)*x[j]+f*(x[j+1]||0))*a*bus.gain.value;
            }
          }
          samples.push({at,kind,boost,pcm:Buffer.from(pcm.buffer).toString('base64')});
          this.end=at+n/32000;active.add(this);
        }
      };
    }
  };
  const ctx={ac,window:{},atob,sound:true,audioBus:bus,document:{hidden:false},p:{tier:0},
    musicBus,musicSource:{},MUSIC_GAIN:music};
  const block=code.slice(code.indexOf('const musicDips='),code.indexOf('function say(s)'));
  vm.runInNewContext(bank+block,ctx);
  for(const [t,key] of sequence){
    ac.currentTime=t;ctx.p.tier=t>6?3:0;
    for(const src of active)if(src.end<=t){src.onended?.();active.delete(src)}
    assert(ctx.sfx(key),key);
    if(['kill','armor','base'].includes(key))ducks.push([t,key!=='kill']);
  }
  assert.equal(samples.length,sequence.length);
  return {version,music,ducks,samples,musicCurve:musicBus.gain.events};
}
const recording=render('campaign.html');
assert.deepEqual(recording,render('mobile-offline/index.html'));
process.stdout.write(JSON.stringify(recording));
