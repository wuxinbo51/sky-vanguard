// node tests/checkpoint214.cjs [campaign.html] [optional V0.21.3 baseline]
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(process.argv[2]||'campaign.html','utf8'),old=process.argv[3]&&fs.readFileSync(process.argv[3],'utf8');
const data=new Map(),traceKey='sky-vanguard.playtest.v1',live=traceKey+'.active';
let throwLive=false,limit=Infinity;
function run(html){
 const s={localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>{if(throwLive&&k===live||k===traceKey&&v.length+(data.get(live)||'').length>limit)throw Error('quota');data.set(k,v)},removeItem:k=>data.delete(k)},$:()=>({}),cloudEnabled:false,time:0,coopMode:true,link:null,level:18,N:70,W:936,H:432,T:36,p:{x:450,y:240,hp:4},base:{x:468,y:360,hp:5},ally:null,secondary:null,kills:0,score:0,joy:[0,0],fire:false,keys:{},foes:[],loot:[],shots:[],walls:[],turrets:[],jade:{run:{}},waveCount:()=>14,baseMin:()=>5,escortProgress:0,shieldBreaks:0,aceDown:false,interceptCount:0,bestStreak:0,streakBonus:0,mission:()=>({name:'带伤突围'})};
 vm.createContext(s);vm.runInContext(html.slice(html.indexOf('const TRACE_KEY='),html.indexOf('// Private opt-in'))+html.slice(html.indexOf('function traceEvent('),html.indexOf('function traceMotion('))+ `
 this.replays=()=>traceHistory; this.rec=()=>recording;`,s);
 return s
}
const s=run(code),b=old&&run(old);
s.traceBegin();
const saved=data.get(traceKey);
s.time=15.01;s.traceCapture();
assert.equal(data.get(traceKey),saved);assert.equal(run(code).replays()[0].summary.seconds,15);
console.log('PASS current-only write and reload');
const partial=data.get(live);s.time=18;s.traceFinish('win','over');assert.equal(data.get(live),undefined);
data.set(live,partial);assert.equal(run(code).replays()[0].result,'win');data.delete(live);
console.log('PASS settlement and stale checkpoint');
s.time=0;s.traceBegin();throwLive=true;s.time=15.1;s.traceCapture();throwLive=false;
assert.equal(JSON.parse(data.get(traceKey))[0].summary.seconds,15.1);s.time=16;s.traceStore();
console.log('PASS quota fallback');
s.time=31;s.traceCapture();const checkpoint=data.get(live);
assert(checkpoint);
limit=1;s.traceStore();assert.equal(data.get(live),checkpoint);
s.time=33;limit=Infinity;
const snapshot=s.packHistory([s.rec(),...s.replays().filter(v=>v.id!==s.rec().id)]);
limit=snapshot.packed.length;s.traceStore();limit=Infinity;
assert.equal(data.get(live),undefined);assert.equal(data.get(traceKey),snapshot.packed);
console.log('PASS restore checkpoint on full quota and retry when space allows only one copy');
const source=Array.from({length:15},(_,id)=>({...s.rec(),id,frames:Array.from({length:340},(_,i)=>({t:i,m:'x'.repeat(351)})),events:Array.from({length:513},(_,i)=>({t:i,type:i%17?'shot':'damage',z:'y'.repeat(219)}))}));
for(const k of [1,7,11,15]){
 const recent=source.slice(0,k);
 const {all,packed}=s.packHistory(recent);
 assert.equal(JSON.stringify(all),packed);
 assert(packed.length<=1800000);
 assert.equal(all[0].id,0);
 if(b)assert(b.packHistory(recent).packed===packed);
}
console.log('PASS packing 1, 7, 11, 15-match histories under quota pressure',b?'identical to baseline':'')
