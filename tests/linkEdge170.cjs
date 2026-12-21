const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {stripTypeScriptTypes}=require('node:module');
const code=stripTypeScriptTypes(fs.readFileSync('supabase/functions/sky-link/index.ts','utf8'));
let handler,post=[],jobs=[];
const token='1'.repeat(32),feed='2'.repeat(32),id='3'.repeat(32),dest='4'.repeat(32);
const ctx={Deno:{serve:f=>handler=f,env:{get:k=>k==='SUPABASE_URL'?'https://test.invalid':'SERVER_ONLY'}},
 EdgeRuntime:{waitUntil:p=>jobs.push(p)},Response,TextDecoder,AbortSignal,console,
 fetch:async (url,o)=>{post.push({url,body:JSON.parse(o.body)});if(url.includes('broadcast'))return Response.json({});
 return Response.json({ok:true,...(url.endsWith('_v4')?{_push:{feed:dest,body:{kind:'invite',name:'测试'}}}:{})})}};
vm.runInNewContext(code,ctx);
const call=async (data,origin='https://wuxinbo51.github.io')=>handler(new Request('https://test.invalid',{method:'POST',headers:{origin},body:JSON.stringify(data)}));
(async()=>{
 const create={v:4,action:'createInvite',token,id,feed,roomToken:token,room:'ABC234',invite:id,target:dest,sdp:'v=0'};
 for(const o of [{id:'bad'},{v:4,action:'test'},{feed:'bad'},{room:'1234'},{token:''},{sdp:'bad'},{sdp:'v=0'+'x'.repeat(24001)}])assert.equal((await call({...create,...o})).status,400);
 assert.equal((await call(create,'https://invalid.example')).status,403);assert.equal((await call({...create,sdp:'x'.repeat(32000)})).status,413);assert.equal(post.length,0);
 const res=await call(create);assert.deepEqual(await res.json(),{ok:true});await Promise.all(jobs);
 assert(post[0].url.endsWith('/rpc/sky_link_v4'));assert(post[1].url.endsWith('/realtime/v1/api/broadcast/sky4:'+dest+'/events/squad?private=true'));
 assert.deepEqual(post[1].body,{kind:'invite',name:'测试'});
 await call({action:'bridge',v:4,token,feed,code:'ABC234'});assert(post.at(-1).url.endsWith('/rpc/sky_link_bridge'));
 assert.deepEqual(post.at(-1).body,{p_code:'ABC234',p_token:token});
 await call({action:'presence',id,token,name:'旧版',status:'idle'});assert(post.at(-1).url.endsWith('/rpc/sky_link_lobby'));
 await call({action:'join',token,code:'ABC234'});assert(post.at(-1).url.endsWith('/rpc/sky_link_signal'));
 console.log('PASS Edge v4 validation, private route, no feed leak, V3 compatibility');
})().catch(e=>{console.error(e);process.exitCode=1});
