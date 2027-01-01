const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {stripTypeScriptTypes}=require('node:module');
const code=stripTypeScriptTypes(fs.readFileSync('supabase/functions/sky-rank/index.ts','utf8'));
const edge=fetch=>{
 let handler;
 vm.runInNewContext(code,{Deno:{serve:f=>handler=f,env:{get:k=>k==='SUPABASE_URL'?'https://example.invalid':'TEST'}},crypto,Response,TextEncoder,fetch});
 return handler;
};
module.exports=edge;
if(require.main===module)(async()=>{
 let rpc,params;
 const call=edge(async(url,opts)=>{
  rpc=url.split('/').at(-1);params=JSON.parse(opts.body);
  return Response.json(rpc==='game_rank_guest_submit'?true:{ok:true});
 });
 const request=(body,origin='https://wuxinbo51.github.io')=>call(new Request('https://example.invalid',{method:'POST',headers:{origin},body:JSON.stringify({game:'sky-vanguard',token:'1'.repeat(64),action:'submit',nickname:'测试',mode:'solo-01',score:21620,...body})}));
 for(const [mode,max] of [['solo-01',100000],['duo-10',150000],['fail-duo-31',150000],['solo-100',200000]]){
  for(const score of [0,9999,10000,10001,21620,max]){
   assert.equal((await request({mode,score})).status,200);assert.equal(params.p_score,score);
  }
  for(const score of [-1,1.1,max+1])assert.equal((await request({mode,score})).status,400);
 }
 for(const wing of [-1,42,0.3,'5',null,{}])assert.equal((await request({action:'wing',mode:'overall',wing})).status,400);
 assert.equal((await request({action:'wing',mode:'overall',wing:1,token:null})).status,400);
 assert.equal((await request({action:'wing',mode:'overall',wing:41})).status,200);assert.equal(rpc,'sky_set_wing');assert.equal(params.p_wing,41);
 const cn='https://empirical-flyingfish-d3a406854a7-1537033465.tcloudbaseapp.com';
 assert.equal((await request({},cn)).headers.get('access-control-allow-origin'),cn);
 assert.equal((await request({},'https://example.net')).status,403);
 assert.equal((await request({action:'list',mode:'chapter-10',scope:'solo'})).status,200);assert.equal(params.p_chapter,10);assert.equal(params.p_scope,'solo');
 assert.equal((await request({action:'list',mode:'solo-01',scope:'duo'})).status,200);assert.equal(params.p_scope,'solo');
 for(const mode of ['overall','chapter-01','solo-101','solo-00','real_duo-01'])assert.equal((await request({mode})).status,400);
 const batch={action:'sync',mode:'overall',items:{'solo-01':21620,'duo-99':13905}};
 assert.equal((await request(batch)).status,200);assert.equal(rpc,'sky_rank_sync_v2');assert.notEqual(params.p_hash,'1'.repeat(64));
 for(const more of [{token:null},{nickname:' '},{focus:'solo-01'},{items:{}},{items:{overall:1}},{items:{'fail-duo-09':-1}},{items:{'solo-01':'10'}},{items:{'real_duo-09':100}}])
 assert.equal((await request({...batch,...more})).status,400);
 const v3={...batch,honors:true,marks:{'solo-01':[4,5]}};
 assert.equal((await request(v3)).status,200);assert.equal(rpc,'sky_rank_sync_v3');assert.deepEqual(params.p_marks,v3.marks);
 for(const marks of [{'solo-01':[3,5]},{'solo-01':[4,3]},{'duo-99':'S'},{'solo-02':[4,4]},[]])
   assert.equal((await request({...v3,marks})).status,400);
 assert.equal((await request({...v3,items:{'fail-solo-01':1000},marks:{'fail-solo-01':[4,5]}})).status,400);
 assert.equal((await request({action:'career',mode:'overall',token:null})).status,400);
 assert.equal((await request({action:'career',mode:'overall'})).status,200);assert.equal(rpc,'sky_career_v3');assert.deepEqual(Object.keys(params),['p_hash']);
 assert.equal((await request({action:'list',mode:'solo-01',honors:true})).status,200);assert.equal(rpc,'sky_rank_board_v3');
 assert.equal((await request({action:'list',mode:'overall',cards:true})).status,200);assert.equal(rpc,'sky_rank_board_v4');
 assert.equal((await request({action:'list',mode:'duo-100',cards:true})).status,200);assert.equal(params.p_stage,100);assert.equal(params.p_scope,'duo');
 console.log('PASS v1/v2/v3/v4, ceilings, scope, guest, CORS, batch and mode validation');
})().catch(e=>{console.error(e);process.exitCode=1});
