// node tests/forgeBaseline280.cjs campaign.html /path/to/0.27.1/campaign.html
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const scaffold=fs.readFileSync(path.join(__dirname,'chapter150.cjs'),'utf8');
const footer=scaffold.slice(scaffold.indexOf("const fs=require('fs')"))
 .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s")
 .replace("ctx.window=ctx","ctx.window=ctx;ctx.collect=collect;ctx.Math=Object.create(Math)")
 .replace('vm.runInNewContext(','const gameSource=(').replace("',ctx)","');new Function(...Object.keys(ctx),gameSource)(...Object.values(ctx))");
function check(){
 sound=musicOn=cloudEnabled=false;
 for(const f of [dash,toggle,land,steerPilot,move,blocked,pilotInput,playerFire,pilotAim,leadPoint,firingAngle,shoot,repair,healPlane,updateAlly,tickOnlineRespawn,packPlane,compactFrame])collect('fn',f.toString());
 let frames=0;
 for(let n=1;n<=100;n++){
  if(n>=71&&n<=80)continue;
  for(const mode of ['solo','ai','host']){
   for(const end of [false,true]){
    if(end&&n%5!==0)continue;
    let seed=7919+n;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    level=n;state='play';coopMode=mode!=='solo';link=mode==='host'?mock('host'):null;
    if(link)Object.assign(link,{started:true,connected:true,round:1});
    reset();clearTouch();
    if(end){kills=spawned=N-1;missionObjects.forEach(o=>o.done=true);spawn(468)}
    const label=n+'/'+mode+(end?'/boss':'/start');
    collect('spec',JSON.stringify([label,mission(),walls,missionObjects,attackPlan,N]));
    for(let i=0;i<330&&state==='play';i++){
     joy=[.86*Math.sin(i*.039+n),-.83*Math.cos(i*.031)];fire=i%29<23;dragAngle=-1.58+Math.sin(i*.023);
     if(i===22||i===218)dash();
     if(i===87||i===103||i===248)toggle();
     step(1/30,false);frames++;
     if(i%15===0||state!=='play'){
      const group=n<=70?'early':'later';
      collect(group,JSON.stringify([label,i,time,state,walls,score,kills,spawned,p,base,ally,secondary,missionObjects,shots,foes,loot,turrets,powerItems,upgrades,escortArrived,escortProgress]));
      if(link)collect('wire',JSON.stringify(compactFrame(link,linkSnapshot())))
     }
    }
   }
  }
 }
 collect('frames',String(frames))
}
function sample(entry){
 const result={},record=(key,x)=>{
  (result[key]??=[]).push(key==='frames'?Number(x):crypto.createHash('sha256').update(x).digest('hex'))
 };
 new Function('checks','require','process','__dirname','collect',footer)('('+check.toString()+')()',require,{argv:['node','probe',entry]},__dirname,record);
 return result
}
assert(process.argv[3],'provide previous game entry');
const before=sample(process.argv[3]),now=sample(process.argv[2]);
for(const [k,a] of Object.entries(before)){
 assert.equal(a.length,now[k].length,k);
 const at=a.findIndex((x,i)=>x!==now[k][i]);assert.equal(at,-1,k+' divergence at sample '+at);
 console.log('identical',k,k==='frames'?a[0]:a.length)
}
