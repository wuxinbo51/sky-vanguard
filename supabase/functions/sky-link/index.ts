const origins=new Set(["https://wuxinbo51.github.io","https://empirical-flyingfish-d3a406854a7-1537033465.tcloudbaseapp.com"]);
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Access-Control-Allow-Origin":origins.has(origin)?origin:"null","Access-Control-Allow-Headers":"content-type","Access-Control-Allow-Methods":"POST,OPTIONS","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json"};
 const reply=(x:object,status=200)=>new Response(JSON.stringify(x),{status,headers});
 if(!origins.has(origin))return reply({error:"origin"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"method"},405);
 try{
 const reader=req.body?.getReader();if(!reader)return reply({error:"body"},400);
 const chunks:Uint8Array[]=[];let n=0;
 while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>30000){await reader.cancel();return reply({error:"size"},413)}chunks.push(value)}
 const bytes=new Uint8Array(n);let pos=0;for(const v of chunks){bytes.set(v,pos);pos+=v.length}
 const x=JSON.parse(new TextDecoder().decode(bytes));
 // V4 still authenticates with private room and lobby tokens. The feed is
 // independent and is used only to receive server notifications.
 if(x?.v===4&&!["inbox","leave"].includes(x.action)){
  const hex=(s:unknown)=>typeof s==="string"&&/^[a-f0-9]{32}$/.test(s);
  const room=(s:unknown)=>typeof s==="string"&&/^[A-Z2-9]{6}$/.test(s);
  const a=x.action;
  const lobby=["presence","createInvite","invite","seen","take","decline"].includes(a);
  const signaling=["create","join","poll","offerMore","answer","peek","close","bridge"].includes(a);
  if(!hex(x.feed)||!hex(x.token)||(!lobby&&!signaling)||(lobby&&!hex(x.id))||
   (lobby&&a!=="presence"&&!hex(x.invite))||(signaling&&!room(x.code))||
   (["createInvite","invite","take"].includes(a)&&!hex(x.roomToken))||
   (["createInvite","invite"].includes(a)&&(!room(x.room)||!hex(x.target)))||
   (["createInvite","create","answer","offerMore"].includes(a)&&(typeof x.sdp!=="string"||x.sdp.length>24000||!x.sdp.startsWith("v=0")))||
   (a==="presence"&&(typeof x.name!=="string"||x.name.length>24||!["idle","waiting","busy"].includes(x.status))))return reply({error:"invalid"},400);
  const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),url=Deno.env.get("SUPABASE_URL");
  if(!key||!url)return reply({error:"unavailable"},503);
  const internal={apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"};
  const rpc=a==="bridge"?"sky_link_bridge":"sky_link_v4";
  const params=a==="bridge"?{p_code:x.code,p_token:x.token}:{p:x};
  const res=await fetch(url+"/rest/v1/rpc/"+rpc,{method:"POST",headers:internal,body:JSON.stringify(params)});
  if(!res.ok)return reply({error:"server unavailable"},503);
  const {_push,...out}=await res.json();
  // Only a verified RPC result can route a notice. The database is always the
  // source of truth. A dropped notification is recovered via inbox/poll/peek.
  if(_push&&hex(_push.feed)&&_push.body&&!out.error){
   const endpoint=url+"/realtime/v1/api/broadcast/sky4:"+_push.feed+"/events/squad?private=true";
   EdgeRuntime.waitUntil(fetch(endpoint,{method:"POST",headers:internal,signal:AbortSignal.timeout(3000),body:JSON.stringify(_push.body)})
    .then(async r=>{if(!r.ok)console.warn("link push fallback",r.status);await r.body?.cancel()}).catch(()=>console.warn("link push timeout")));
  }
  return reply(out);
 }
 if(x&&["presence","inbox","invite","accept","decline","leave"].includes(x.action)){
  if(typeof x.id!=="string"||!/^[a-f0-9]{32}$/.test(x.id)||typeof x.token!=="string"||!/^[a-f0-9]{32}$/.test(x.token))return reply({error:"invalid"},400);
  const str=(k:string,max:number)=>typeof x[k]==="string"&&x[k].length<=max?x[k]:null;
  const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),url=Deno.env.get("SUPABASE_URL");if(!key||!url)return reply({error:"unavailable"},503);
  const res=await fetch(url+"/rest/v1/rpc/sky_link_lobby",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({p_action:x.action,p_id:x.id,p_token:x.token,p_name:str("name",24),p_status:str("status",10),p_target:str("target",32),p_room:str("room",6),p_room_token:str("roomToken",32),p_invite:str("invite",32)})});
  if(!res.ok)return reply({error:"server unavailable"},503);return reply(await res.json());
 }
 if(!x||!["create","join","answer","poll","close"].includes(x.action)||typeof x.code!=="string"||!/^[A-Z2-9]{6}$/.test(x.code)||typeof x.token!=="string"||!/^[a-f0-9]{32}$/.test(x.token)||(["create","answer"].includes(x.action)&&(typeof x.sdp!=="string"||x.sdp.length>24000||!x.sdp.startsWith("v=0"))))return reply({error:"invalid"},400);
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),url=Deno.env.get("SUPABASE_URL");if(!key||!url)return reply({error:"unavailable"},503);
 const res=await fetch(url+"/rest/v1/rpc/sky_link_signal",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({p_action:x.action,p_code:x.code,p_token:x.token,p_sdp:x.sdp??null})});
 if(!res.ok)return reply({error:"server unavailable"},503);
 return reply(await res.json());
 }catch{return reply({error:"invalid request"},400)}
});
