// Public list endpoint, submissions require possession of a high-entropy guest token.
// No service-role credential is ever sent to a browser. Browser-supplied scores are provisional.
const allowed = new Set(["sky-vanguard:progress","sky-vanguard:overall",...Array.from({length:10},(_,i)=>"sky-vanguard:chapter-"+String(i+1).padStart(2,"0")),...Array.from({length:100},(_,i)=>String(i+1).padStart(2,"0")).flatMap(n=>["sky-vanguard:solo-"+n,"sky-vanguard:duo-"+n,"sky-vanguard:fail-solo-"+n,"sky-vanguard:fail-duo-"+n])]);
const origins=new Set(["https://wuxinbo51.github.io","https://empirical-flyingfish-d3a406854a7-1537033465.tcloudbaseapp.com"]);
const baseHeaders={"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"content-type, apikey, authorization, x-client-info","Vary":"Origin","Content-Type":"application/json","Cache-Control":"no-store"};
const hash = async(token:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)))).map(x=>x.toString(16).padStart(2,"0")).join("");
async function rpc(name:string,args:Record<string,unknown>){
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)throw new Error("Backend configuration unavailable");
 const r=await fetch(url+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(args)});
 if(!r.ok)throw new Error("Database request failed");return await r.json();
}
const levelKey=/^(fail-)?(solo|duo)-(0[1-9]|[1-9][0-9]|100)$/;
function ceiling(mode:string){
 const n=Number(mode.split("-").pop());
 return 100000+(n%5===0?50000:0)+(n>30?50000:0);
}
Deno.serve(async req=>{
 const origin=req.headers.get("origin");
 const headers={...baseHeaders,...(origin&&origins.has(origin)?{"Access-Control-Allow-Origin":origin}:{})};
 const response=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!origins.has(origin))return response({error:"Origin not allowed"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return response({error:"Method not allowed"},405);
 try{
  const raw=await req.text();if(raw.length>2048)return response({error:"Request too large"},413);
  const b=JSON.parse(raw);if(!b||typeof b.mode!=="string"||b.game!=="sky-vanguard"||!allowed.has(b.game+":"+b.mode))return response({error:"Unknown leaderboard"},400);
  const token=typeof b.token==="string"&&/^[0-9a-f]{64}$/.test(b.token)?b.token:null;
  const base={p_game:b.game,p_mode:b.mode,p_hash:token?await hash(token):null};
  if(b.action==="wing"){
   if(!token||b.mode!=="overall"||!Number.isInteger(b.wing)||b.wing<0||b.wing>41)return response({error:"Invalid appearance"},400);
   return response(await rpc("sky_set_wing",{p_hash:base.p_hash,p_wing:b.wing}));
  }
  if(b.action==="career"){
   if(!token||b.mode!=="overall")return response({error:"Invalid player"},400);
   return response(await rpc("sky_career_v3",{p_hash:base.p_hash}));
  }
  if(b.action==="list"){
   const offset=Number.isSafeInteger(b.offset)?Math.max(0,Math.min(100000,b.offset)):0;
   if(b.mode==="overall"||b.mode.startsWith("chapter-")||(!b.mode.startsWith("fail-")&&levelKey.test(b.mode))){
    const single=levelKey.test(b.mode);
    const scope=single?b.mode.split("-")[0]:b.scope??"all";
    if(!["all","solo","duo"].includes(scope))return response({error:"Invalid scope"},400);
    return response(await rpc(b.cards===true?(b.wings===true?"sky_rank_board_v5":"sky_rank_board_v4"):b.honors===true?"sky_rank_board_v3":"sky_rank_board_v2",{p_hash:base.p_hash,p_scope:scope,p_chapter:b.mode.startsWith("chapter-")?Number(b.mode.slice(8)):0,
      p_stage:single?Number(b.mode.split("-")[1]):0,p_offset:offset,p_limit:50}));
   }
   if(b.mode==="progress")return response(await rpc("sky_rank_progress",{p_hash:base.p_hash,p_offset:offset,p_limit:50}));
   const rows=await rpc("game_rank_guest_list",{...base,p_offset:offset,p_limit:50});
   const me=token?await rpc("game_rank_guest_me",base):[];
   return response({rows,me:me[0]??null});
  }
  if(b.action==="sync"){
   if(!token||typeof b.nickname!=="string"||!b.items||typeof b.items!=="object"||Array.isArray(b.items))return response({error:"Invalid player or batch"},400);
   const name=b.nickname.trim(),keys=Object.keys(b.items);
   if(!name||Array.from(name).length>12||/[\x00-\x1f\x7f]/.test(name)||keys.length<1||keys.length>24||
    keys.some(m=>!levelKey.test(m)||!Number.isSafeInteger(b.items[m])||b.items[m]<0||b.items[m]>9999999)||
    (b.focus!=null&&(keys.length!==1||keys[0]!==b.focus)))return response({error:"Invalid scores"},400);
   if(b.honors===true){
    const marks=b.marks??{};
    if(typeof marks!=="object"||Array.isArray(marks)||Object.keys(marks).some(k=>!keys.includes(k)||k.startsWith("fail-")||
     !Array.isArray(marks[k])||marks[k].length!==2||marks[k][0]!==4||![4,5].includes(marks[k][1])))return response({error:"Invalid marks"},400);
    return response(await rpc("sky_rank_sync_v3",{p_hash:base.p_hash,p_nickname:name,p_items:b.items,p_focus:b.focus??null,p_marks:marks}));
   }
   return response(await rpc("sky_rank_sync_v2",{p_hash:base.p_hash,p_nickname:name,p_items:b.items,p_focus:b.focus??null}));
  }
  if(b.action==="rename"){
   if(!token||typeof b.nickname!=="string")return response({error:"Invalid player"},400);
   const name=b.nickname.trim();if(!name||Array.from(name).length>12||/[\x00-\x1f\x7f]/.test(name))return response({error:"Invalid nickname"},400);
   const changed=await rpc("game_rank_guest_rename",{p_hash:base.p_hash,p_nickname:name});
   return response({ok:true,changed});
  }
  if(b.action==="submit"){
   if(b.mode==="progress"||b.mode==="overall"||b.mode.startsWith("chapter-"))return response({error:"Progress is calculated on the server"},400);
   if(!token||typeof b.nickname!=="string"||!Number.isSafeInteger(b.score)||b.score<0||b.score>ceiling(b.mode))return response({error:"Invalid score or player"},400);
   const name=b.nickname.trim();if(!name||Array.from(name).length>12||/[\x00-\x1f\x7f]/.test(name))return response({error:"Invalid nickname"},400);
   const ok=await rpc("game_rank_guest_submit",{...base,p_nickname:name,p_score:b.score});
   return ok?response({ok:true}):response({error:"Please retry after 3 seconds"},429);
  }
  return response({error:"Unknown action"},400);
 }catch(_){return response({error:"Leaderboard temporarily unavailable"},503)}
});
