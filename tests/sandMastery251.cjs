// Mastery event sequences are deterministic fixtures, not a playability sample.
// Run next to chapter150.cjs and sandFlights250.cjs in tests/.
const fs=require('node:fs'),path=require('node:path');
const root=fs.existsSync(path.join(__dirname,'chapter150.cjs'))?__dirname:path.join(__dirname,'sky/tests');
const chapter=fs.readFileSync(path.join(root,'chapter150.cjs'),'utf8');
const checks=String.raw`
sound=musicOn=cloudEnabled=false;
const storage={};
localStorage.setItem=(k,s)=>storage[k]=JSON.parse(s);
const oldSave=JSON.stringify(progress);
function fresh(n,online=false){
 clearDebrief();level=n;state='play';coopMode=online;link=online?mock('host'):null;
 if(link)Object.assign(link,{connected:true,started:true,round:1});
 reset();clearTouch()
}
function event(type,n=1,data={}){for(let i=0;i<n;i++)traceEvent('sand_'+type,data)}
function success(n){
 switch(n){
 case 41:
  for(const o of missionObjects){cargo=o;event('gust',3,{kind:'delivery'})}
  cargo=null;break;
 case 42:event('prism',2);break;
 case 43:event('shortcut',2);break;
 case 44:event('chain',3);event('rescue',3);break;
 case 45:for(const phase of [1,2]){event('pin',1,{kind:'lure'});event('open',1,{kind:'counter',phase})}break;
 case 46:event('focus',3);event('reverse');break;
 case 47:event('convoy_safe',3);break;
 case 48:event('den',4);break;
 case 49:event('sunrise',4);event('intercept',4);break;
 case 50:
  event('sunrise',4);event('intercept',3);
  // The last launch is the opposite-side second sun.
  const fields=dunes.snapshot();fields[25]=2;dunes.read(fields);
  event('intercept');break
 }
}
for(const n of [1,40,51,100]){
 fresh(n);event('intercept',7);assert(!dunes.exReady()&&!dunes.mastery(n)&&!dunes.mastered(n))
}
for(let n=41;n<=50;n++){
 fresh(n);assert(!dunes.exReady());
 assert(!dunes.mastered(n));
 const crest=dunes.mastery(n)[0];
 assert(/^[\u4e00-\u9fff]{1,10}$/.test(crest),'save transfer whitelist');
 const original=score;
 success(n);assert(dunes.exReady(),'eligible '+n);
 dunes.report(false,true);assert(!dunes.mastered(n));assert($('rMission').textContent.includes('精通'));
 dunes.report(false,false);assert(!dunes.mastered(n));
 assert.equal(score,original);
 fresh(n);assert(!dunes.exReady());
 progress.medals[n]=['无伤飞行',dunes.mark(n)[0]];
 success(n);dunes.report(true,false);dunes.report(true,false);
 assert(dunes.mastered(n));assert.equal(storage[CAMPAIGN_KEY].medals[n].join(),['无伤飞行',dunes.mark(n)[0],crest].join());
 fresh(n);assert(!dunes.exReady());assert(dunes.mastered(n));
 assert($('rMission').textContent.length<=23)
}
console.log('PASS ten mastery conditions, pause, defeat, restart, repeat victory, portable medals, no score changes');
fresh(41);cargo=missionObjects[0];event('gust',4,{kind:'delivery'});assert(!dunes.exReady());
fresh(44);event('rescue',3);assert(!dunes.exReady());
fresh(45);event('open',1,{phase:1,kind:'normal'});success(45);assert(!dunes.exReady());
fresh(46);event('focus',3);assert(!dunes.exReady());
fresh(47);traceEvent('escort_arrive');assert(dunes.exReady());
fresh(47);baseHit('enemy',base);base.hp=5;traceEvent('escort_arrive');assert(!dunes.exReady());success(47);assert(dunes.exReady());
fresh(49);traceEvent('damage',{source:'sand_ray'});success(49);assert(!dunes.exReady());
fresh(49,true);traceEvent('ally_damage',{source:'sand_ray'});success(49);assert(!dunes.exReady());
fresh(50);event('sunrise',4);event('intercept',4);assert(!dunes.exReady());
fresh(50);success(50);event('sunrise');assert(!dunes.exReady());event('impact');assert(!dunes.exReady());
console.log('PASS duplicate cargo, failed bait, repaired convoy, assisted rescue, missed beams and double sun');
for(const compact of [true,false])for(let n=41;n<=50;n++){
 progress=JSON.parse(oldSave);
 fresh(n,true);success(n);assert(dunes.exReady());
 const packet=JSON.parse(JSON.stringify(compact?compactFrame(link,linkSnapshot()):linkSnapshot()));
 link=mock('guest');link.connected=true;applyLinkSnapshot(link,packet);
 assert(link.started&&link.lastSnapshotSeq===packet.seq,'guest '+n);
 assert(dunes.exReady(),'incoming '+n);
 const fields=dunes.snapshot();
 dunes.read(fields.slice(0,3));assert(!dunes.exReady());
 dunes.read(fields);assert(dunes.exReady());
 if(n===50){event('impact');assert(dunes.exReady(),'guest cannot change results')}
 dunes.report(true,false);assert(dunes.mastered(n))
}
console.log('PASS twenty cooperative raw and compact transfers, incomplete frames and guest authority');
`;
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')"))
 .replace("super.src=fs.readFileSync(path.join(path.dirname(file),s))","void s");
new Function('checks','require','process','__dirname',footer)(checks,require,process,root);
