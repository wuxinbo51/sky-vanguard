const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {stripTypeScriptTypes}=require('node:module');
const code=stripTypeScriptTypes(fs.readFileSync('supabase/functions/sky-public-playtest/index.ts','utf8'));
let handler,saved;
vm.runInNewContext(code,{Deno:{serve:f=>handler=f,env:{get:k=>k==='SUPABASE_URL'?'https://example.invalid':'SERVER'}},
 Response,TextDecoder,console,fetch:async (url,o)=>{saved=JSON.parse(o.body).p_payload;return Response.json('ok')}});
const call=async(mode,network)=>{
 const record={schema:1,id:'test-id',version:'0.17.2',result:'abandoned',summary:{level:1,seconds:5,mode},metrics:{counts:{},network},events:[],frames:[{t:1,p:[3,5]}]};
 const res=await handler(new Request('https://example.invalid',{method:'POST',headers:{origin:'https://wuxinbo51.github.io'},body:JSON.stringify({client:'1'.repeat(32),record})}));
 assert.equal(res.status,200);return saved.metrics.network
};
(async()=>{
 const ok={fast:false,bridge:true,hostElapsedMs:6020,guestElapsedMs:5150,rttMeanMs:38,guestSlow:2,inviteRoute:'push'};
 const invalid={token:'private',name:'private',code:'private',hostReadyMs:-2,createMs:0.1,guestReadyMs:1e9,guestFrames:'private',waits:{},guestWaits:[],snapshots:null};
 assert.deepEqual(await call('real_duo',{...ok,...invalid}),ok);
 assert.equal(await call('real_duo',{...invalid,fast:'private',inviteRoute:'private'}),undefined);
 for(const mode of ['solo','ai_duo','real_duo'])assert.equal(await call(mode),undefined);
 assert.equal(await call('solo',ok),undefined);assert.equal(await call('ai_duo',ok),undefined);
 console.log('PASS private diagnostics allowlist, bounds, no credentials, solo & AI isolation, backward compatibility')
})().catch(e=>{console.error(e);process.exitCode=1});
