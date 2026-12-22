// Node 22.13+ • no external calls or stored credentials. Optional local replay as argv[2].
const fs=require('node:fs'), assert=require('node:assert/strict');
const {stripTypeScriptTypes}=require('node:module');
const origins=['https://wuxinbo51.github.io','https://empirical-flyingfish-d3a406854a7-1537033465.tcloudbaseapp.com'];
const source='supabase/functions/sky-public-playtest/index.ts';
function handler(path){
 let receive;
 const deno={serve:fn=>{receive=fn},env:{get:()=> 'mock'}};
 let store;
 const capture=async (url,opts)=>{
  assert.equal(url,'mock/rest/v1/rpc/sky_submit_public_playtest');
  store=JSON.parse(opts.body).p_payload;
  return Response.json('ok');
 };
 new Function('Deno','fetch',stripTypeScriptTypes(fs.readFileSync(path,'utf8')))(deno,capture);
 return async(body,origin=origins[0])=>{
  store=null;
  const res=await receive(new Request('https://local.invalid/test',{method:'POST',headers:{origin},body}));
  return {status:res.status,reply:await res.json(),store};
 };
}
function encoder(file){
 const page=fs.readFileSync(file,'utf8');
 const from=page.indexOf('function cloudSample('),to=page.indexOf('function cloudQueue(');
 assert(from>=0&&to>from);
 return new Function('cloudClient',page.slice(from,to)+';return cloudSnapshot')('a'.repeat(32));
}
const sample={schema:1,id:'fixture',version:'0.18.5',result:'win',summary:{level:10,seconds:44.3,mode:'ai_duo'},
 metrics:{counts:{sky_claim:1,sky_drop:2}},frames:[{t:0,p:[1,2]}],
 events:[{t:0,type:'start'},{t:3,type:0,p:[306,270]},{t:4,type:0},{t:8,type:4,p:[630,270]},{t:44.3,type:'finish'}]};
async function tests(){
 const submit=handler(source);
 for(const [idx,file] of ['campaign.html','mobile-offline/index.html'].entries()){
  const snapshot=encoder(file),origin=origins[idx];
  for(const force of [true,false]){
   for(const level of [1,5,6,7,8,9,10]){
    const record=structuredClone(sample);record.summary.level=level;
    const data=await submit(snapshot(record,force),origin);
    assert.equal(data.status,200);assert.equal(data.reply.ok,true);
    const detailed=force||level===5||level===10;
    assert.deepEqual(data.store.events.map(e=>e.type),detailed?['start','sky_drop','sky_claim','sky_drop','finish']:['start','finish']);
    if(detailed)assert.deepEqual(data.store.events.map(e=>e.kind),[undefined,0,0,4,undefined]);
    assert.deepEqual(data.store.metrics.counts,sample.metrics.counts);
   }
   if(process.argv[2]){
    const original=fs.readFileSync(process.argv[2],'utf8'),r=JSON.parse(original),body=snapshot(r,force);
    if(process.argv[3]){
     const old=await handler(process.argv[3])(body,origin);
     assert.equal(old.status,400);assert.equal(old.reply.error,'events');assert.equal(old.store,null);
    }
    const {status,store}=await submit(body,origin);assert.equal(status,200);
    assert.deepEqual(store.frames,r.frames);assert.deepEqual(store.summary,r.summary);
    assert.equal(store.events.length,r.events.length);assert.deepEqual(store.metrics.counts,r.metrics.counts);
    for(const key of ['sky_drop','sky_claim'])assert.equal(store.events.filter(e=>e.type===key).length,r.metrics.counts[key]);
    for(let k=0;k<r.events.length;k++){
     const a=r.events[k],b=store.events[k];assert.equal(a.t,b.t);
     if(typeof a.type==='number')assert.deepEqual(b,{...a,kind:a.type,type:a.p?'sky_drop':'sky_claim'});
     else assert.equal(b.type,a.type);
    }
    console.log(file,force?'manual':'auto','validated replay',r.frames.length,'frames',store.events.length,'events');
   }
  }
  const restored=await submit(snapshot(sample),origin);
  const current={...sample,events:restored.store.events};
  const normal=await submit(snapshot(current),origin);
  assert.deepEqual(normal.store,restored.store);
  const badOrigin=await submit(snapshot(sample),'https://example.invalid');assert.equal(badOrigin.status,403);assert.equal(badOrigin.store,null);
  for(const e of [{type:5},{type:-1},{type:1.2},{type:'1'},{type:1,p:[-5,3]},{type:2,p:[1,null]},{type:2,p:[]},{type:2,unexpected:'x'},{type:1,t:null},{type:'unknown with spaces'}]){
   const record=structuredClone(sample);record.events[2]={t:4,...e};
   const rejected=await submit(snapshot(record),origin);assert.equal(rejected.status,400);assert.equal(rejected.reply.error,'events');assert.equal(rejected.store,null);
  }
  for(const mutate of [r=>r.metrics.counts={},r=>r.metrics.counts.sky_drop=1,r=>r.metrics.counts.sky_claim=9,r=>r.summary.level=11]){
   const record=structuredClone(sample);mutate(record);
   const bad=await submit(snapshot(record),origin);assert.equal(bad.status,400);assert.equal(bad.store,null);
  }
 }
 console.log('Passed both upload paths, legacy and named events, summary, validation and origins.');
}
tests().catch(e=>{console.error(e.message.slice(0,320),e.stack.split('\n').slice(-2).join('\n'));process.exitCode=1});
