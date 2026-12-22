const origins=new Set(["https://wuxinbo51.github.io","https://empirical-flyingfish-d3a406854a7-1537033465.tcloudbaseapp.com"]);
const baseCors={"Access-Control-Allow-Headers":"content-type","Access-Control-Allow-Methods":"POST,OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const object=(x:unknown)=>!!x&&typeof x==="object"&&!Array.isArray(x);
const pick=(o:any,keys:string[])=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]));
const finite=(x:unknown)=>typeof x==="number"&&Number.isFinite(x);
const numtree=(x:any,depth=0):boolean=>depth<6&&(x===null||finite(x)||typeof x==="boolean"||typeof x==="string"&&x.length<=120||Array.isArray(x)&&x.length<=1500&&x.every(y=>numtree(y,depth+1)));
// Chapter 1 clients through 0.18.5 recorded the prize index over the event
// name. Only the drop has coordinates. Counters retained the original names.
function decodePrizeEvents(events:any[],counts:Record<string,unknown>,level:number){
 if(level>10)return;
 const seen={sky_drop:0,sky_claim:0};
 for(const e of events){
  if(e?.type==="sky_drop")seen.sky_drop++;
  if(e?.type==="sky_claim")seen.sky_claim++;
  if(!object(e)||!Number.isInteger(e.type)||e.type<0||e.type>4)continue;
  const drop=Object.hasOwn(e,"p"),name=drop?"sky_drop":"sky_claim";
  if(!Object.hasOwn(e,"t")||Object.keys(e).length!==(drop?3:2))continue;
  if(drop&&(!Array.isArray(e.p)||e.p.length!==2||!e.p.every(finite)||
     e.p[0]<0||e.p[0]>936||e.p[1]<0||e.p[1]>432))continue;
  const total=counts[name];
  if(typeof total!=="number"||!Number.isInteger(total)||total>8||seen[name]>=total)continue;
  seen[name]++;
  e.kind=e.type;
  e.type=name;
 }
}
Deno.serve(async req=>{
 const origin=req.headers.get("origin");
 const cors={...baseCors,...(origin&&origins.has(origin)?{"Access-Control-Allow-Origin":origin}:{})};
 const reply=(s:number,x:object)=>new Response(JSON.stringify(x),{status:s,headers:{...cors,"Content-Type":"application/json"}});
 if(!origin||!origins.has(origin))return reply(403,{error:"origin"});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply(405,{error:"method"});
 if(Number(req.headers.get("content-length")||0)>700000)return reply(413,{error:"size"});
 try{
 const reader=req.body?.getReader();if(!reader)return reply(400,{error:"body"});
 const parts:Uint8Array[]=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>700000){await reader.cancel();return reply(413,{error:"size"})}parts.push(value)}
 const bytes=new Uint8Array(size);let offset=0;for(const v of parts){bytes.set(v,offset);offset+=v.length}
 const x=JSON.parse(new TextDecoder().decode(bytes));
 if(!object(x)||!object(x.record)||typeof x.client!=="string"||!/^[a-f0-9]{32}$/.test(x.client))return reply(400,{error:"invalid envelope"});
 const r=x.record;
 if(r.schema!==1||typeof r.id!=="string"||!/^[a-zA-Z0-9_-]{3,80}$/.test(r.id)||typeof r.version!=="string"||!/^0\.[0-9]{1,3}\.[0-9]{1,3}$/.test(r.version)||!["win","lost","abandoned"].includes(r.result)||!object(r.summary)||!object(r.metrics)||!object(r.metrics.counts)||!finite(r.summary.seconds)||r.summary.seconds<0||r.summary.seconds>7200||!Array.isArray(r.frames)||r.frames.length<1||r.frames.length>3601||!Array.isArray(r.events)||r.events.length>12000)return reply(400,{error:"invalid record"});
 const summary=pick(r.summary,["seconds","mode","enemyTotal","level","levelName","kills","score","hp","base","secondary","escortProgress","blockadeCrosses","shieldBreaks","aceDown","energy","intercepts","bestStreak","streakBonus","allyHp","allyKills","allyDefense"]);
 if(!Number.isInteger(summary.level)||summary.level<1||summary.level>100||!Object.values(summary).every(v=>numtree(v)))return reply(400,{error:"summary"});
 const metrics=pick(r.metrics,["playerHits","distance","moveSeconds","blockedSeconds","nearEnemySeconds","lowHpSeconds","fireSeconds","energyCollected","energySpent"]);
 if(!Object.values(metrics).every(v=>finite(v)))return reply(400,{error:"metrics"});
 const counts=Object.fromEntries(Object.entries(r.metrics.counts).filter(([k,v])=>/^[a-z_]{1,40}$/.test(k)&&finite(v)).slice(0,120));metrics.counts=counts;
 // Optional summary for human co-op only. Accept a bounded set of counters,
 // durations, boolean transport flags and the invitation route. Never pass
 // free text, player identities, connection descriptions or credentials.
 if(summary.mode==="real_duo"&&object(r.metrics.network)){
  const n=r.metrics.network;
  const net:Record<string,number|boolean|string>={};
  for(const k of ["createMs","receiptMs","hostReadyMs","guestReadyMs","takeMs","hostFrames","hostSlow","guestFrames","guestSlow","waits","guestWaits","inputGapMaxMs","frameGapMaxMs","snapshotSeqGaps","snapshots","rttMeanMs","rttMaxMs","guestRttMeanMs","hostBackpressure","hostElapsedMs","guestElapsedMs"]){
   if(Number.isSafeInteger(n[k])&&n[k]>=0&&n[k]<=10000000)net[k]=n[k];
  }
  for(const k of ["fast","bridge"])if(typeof n[k]==="boolean")net[k]=n[k];
  if(["push","inbox","code"].includes(n.inviteRoute))net.inviteRoute=n.inviteRoute;
  if(Object.keys(net).length)metrics.network=net;
 }
 const frames=r.frames.map((f:any)=>object(f)?pick(f,["t","ally","p","b","k","s","w","input","e","a","l","m","u"]):null);
 if(!frames.every((f:any)=>f&&finite(f.t)&&Array.isArray(f.p)&&Object.values(f).every(v=>numtree(v))))return reply(400,{error:"frames"});
 decodePrizeEvents(r.events,counts,summary.level);
 const events=r.events.map((e:any)=>object(e)?pick(e,["t","type","p","dir","alt","assisted","target","offset","wave","pattern","kind","role","lane","n","amount","energy","kills","streak","bonus","hp","base","team","reflected","phase","follow","duration","cooldown","skill","reason","result","name","mode","level","allyLane","wall","bullet","cost","distance","source","options","affected","blocks","targets","earned","new","preferred","musicEnabled","soundEnabled"]):null);
 if(!events.every((e:any)=>e&&finite(e.t)&&typeof e.type==="string"&&/^[a-z_]{1,40}$/.test(e.type)&&Object.values(e).every(v=>numtree(v))))return reply(400,{error:"events"});
 const id="pub-"+x.client+"-"+r.id;const payload={schema:1,id,version:r.version,result:r.result,reason:typeof r.reason==="string"?r.reason.slice(0,100):"",started:typeof r.started==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(r.started)?r.started.slice(0,30):"",summary,metrics,frames,events,map:{w:936,h:432,tile:36},source:"public_playtest",cloudResolution:["light","detailed"].includes(r.cloudResolution)?r.cloudResolution:"legacy",storageReduced:!!r.storageReduced,eventsDropped:finite(r.eventsDropped)?r.eventsDropped:0};
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),url=Deno.env.get("SUPABASE_URL");if(!key||!url)return reply(503,{error:"configuration"});
 const res=await fetch(url+"/rest/v1/rpc/sky_submit_public_playtest",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({p_record_id:id,p_version:r.version,p_result:r.result,p_seconds:summary.seconds,p_payload:payload})});
 if(!res.ok){console.error("storage status",res.status);return reply(503,{error:"storage"})}
 const result=await res.json();if(result==="limit")return reply(429,{error:"daily quota"});if(result!=="ok"&&result!=="duplicate")return reply(400,{error:"invalid record"});
 return reply(200,{ok:true,id,duplicate:result==="duplicate"});
 }catch(e){return reply(400,{error:"invalid request"})}
});
