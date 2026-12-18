/* Sky Vanguard: independent guest identity and server-confirmed rankings. */
(()=>{
"use strict";const assetRoot=new URL(location.pathname.includes("/mobile-offline/")?"../":"./",location.href);
const ENDPOINT="https://snipfqffnfhxiuehjxqh.supabase.co/functions/v1/sky-rank",PREFIX="sky-vanguard.rank.v1.";
const get=k=>{try{return localStorage.getItem(PREFIX+k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(PREFIX+k,v)}catch{}};
let token=get("token"),name=get("name")||"",cfg=null,dialog=null,identity=null,settlement=null,view="solo",stage=1,offset=0,seq=0,posting=false,queue={},renameDirty=get("rename")||"";
try{queue=JSON.parse(get("pending")||"{}")||{}}catch{}
if(!/^[a-f0-9]{64}$/.test(token||"")){try{token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");put("token",token)}catch{token=null}}
const clean=s=>Array.from(String(s||"").trim()).slice(0,12).join("");
const valid=s=>!!s&&!/[\x00-\x1f\x7f]/.test(s);
name=valid(clean(name))?clean(name):"";
const chapter=()=>Math.ceil(stage/10);
const board=n=>"chapter-"+String(n).padStart(2,"0");
const mode=()=>view==="chapter"?board(chapter()):view==="progress"?"overall":view+"-"+String(stage).padStart(2,"0");
const label=m=>m==="overall"?"百关总榜":m.startsWith("chapter-")?cfg.worlds[chapter()-1]+" · 第 "+(chapter()*10-9)+"–"+chapter()*10+" 关":(m.startsWith("solo")?"单人榜":"双机 AI 协作榜")+" · 第"+Number(m.split("-")[1])+"关";
const el=id=>document.getElementById(id);
const q=k=>dialog.querySelector('[data-sr="'+k+'"]');
const persist=()=>put("pending",JSON.stringify(queue));
const openModal=d=>{if(!d.open){if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","")}};
const closeModal=d=>{if(d?.open){if(typeof d.close==="function")d.close();else d.removeAttribute("open")}};
async function request(action,m,params={}){
 if(!token)throw Error("当前浏览器不支持安全玩家身份");
 const ctrl=typeof AbortController==="function"?new AbortController():null,timer=setTimeout(()=>ctrl?.abort(),12000);
 try{const r=await fetch(ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({game:"sky-vanguard",mode:m,action,token,...params}),...(ctrl?{signal:ctrl.signal}:{})});const data=await r.json();if(!r.ok)throw Error(data.error||"网络错误");return data}finally{clearTimeout(timer)}
}
function updateName(){if(el("skyRankName"))el("skyRankName").textContent=name||"设置昵称"}
function saveName(raw){const n=clean(raw);if(!valid(n))return false;name=n;put("name",n);renameDirty=n;put("rename",n);updateName();return true}
async function syncName(){
 if(!renameDirty)return;
 const n=renameDirty;await request("rename","solo-01",{nickname:n});if(renameDirty===n){renameDirty="";put("rename","")}
}
const css=document.createElement("style");css.textContent=`
#skyRankLobby{display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap;margin:5px auto;color:#a4d8ed}
#skyRankLobby button{font-size:clamp(10px,1.5cqw,14px);padding:5px 10px}#skyRankOpen{background:#705324;border-color:#e8be79;color:#fff1c5}#skyRankName{max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sky-rank-modal{box-sizing:border-box;color:#e9f6ff;background:linear-gradient(155deg,#223f56,#102437);border:1px solid #719eb7;border-radius:14px;max-width:94vw;width:min(540px,94vw);max-height:90vh;max-height:90dvh;overflow:auto;padding:14px;overscroll-behavior:contain;touch-action:pan-y;text-align:left;font:14px system-ui;z-index:100000}
.sky-rank-modal::backdrop{background:#071522e8}.sky-rank-modal *{box-sizing:border-box;touch-action:pan-y}.sky-rank-modal[hidden],.sky-rank-modal [hidden]{display:none!important}.sky-rank-modal button,.sky-rank-modal select,.sky-rank-modal input{font:700 13px system-ui;padding:7px 10px;border:1px solid #7298b1;border-radius:7px;background:#284860;color:#eef8ff;min-width:0;touch-action:manipulation}
.sky-rank-modal input{user-select:text;-webkit-user-select:text;text-align:center;font-size:16px}.sky-rank-modal button:disabled{opacity:.45}.sky-rank-modal .sr-gold{background:#f1bd64;color:#2c2216;border-color:#ffdc9d}.sky-rank-modal .sr-active{background:#306a79;border-color:#a4e9ef}
.sky-rank-modal .sr-line{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.sky-rank-modal .sr-note{font-size:11px;color:#b7d6e8;margin:5px 0}.sky-rank-modal .sr-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:9px 5px;background:#183246;border:1px solid #a58250;border-radius:9px;margin:6px 0;text-align:center}.sr-metrics small{display:block;color:#c3dbea;font-size:11px}.sr-metrics b{display:block;color:#ffe0a1;font-size:clamp(17px,4vw,27px);margin:2px 0}.sr-row{display:grid;grid-template-columns:38px 1fr auto;gap:6px;padding:7px 5px;align-items:center;border-bottom:1px solid #38546b;font-size:13px}.sr-row span{overflow-wrap:anywhere}.sr-row strong{color:#ffcf84;white-space:nowrap}.sr-row.sr-me{background:#245c50;outline:1px solid #8af4c7;border-radius:6px}
#sky-rank-dialog [data-sr="rows"]{max-height:32vh;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.sr-own{background:#1b4950;border:1px solid #4b8a83;border-radius:6px;padding:6px;font-size:12px;color:#c6fbe7}.sr-identity{max-width:400px;text-align:center}.sr-identity form{display:grid;gap:7px}.sr-identity h2{font-size:20px;color:#ffda8f;margin:4px}.sr-identity p{margin:5px 0 9px;color:#c7dce9;font-size:12px}
`;document.head.appendChild(css);
function editName(first=!name){
 if(identity?.open)return;
 const d=document.createElement("dialog");identity=d;d.className="sky-rank-modal sr-identity";d.id="sky-rank-identity";
 d.innerHTML='<h2>'+(first?'创建飞行员昵称':'修改飞行员昵称')+'</h2><p>1–12 字 · 昵称将在全服排行榜公开</p><form><input aria-label="飞行员昵称" maxlength="12" placeholder="输入你的昵称" autocomplete="off"><button type="button" data-act="random">随机昵称</button><button type="submit" class="sr-gold">'+(first?'确认昵称 · 进入大厅':'保存昵称')+'</button><button type="button" data-act="cancel" '+(first?'hidden':'')+'>取消</button></form><p>无需注册 · 昵称确认后公开；同一浏览器入口保留身份与成绩</p>';
 const f=d.querySelector("input");f.value=name; if(first&&!name)try{f.value=clean(localStorage.getItem("sky-vanguard.offline.nickname")||"")}catch{}
 d.querySelector('[data-act="random"]').onclick=()=>{const names=["苍穹先锋","星际飞鹰","疾风队长","雷霆飞行员","银河猎手","破晓之翼"];f.value=names[Math.floor(Math.random()*names.length)]+Math.floor(10+Math.random()*90)};
 d.querySelector('[data-act="cancel"]').onclick=()=>closeModal(d);
 d.querySelector("form").onsubmit=e=>{e.preventDefault();if(!saveName(f.value)){f.setCustomValidity("请输入有效昵称");f.reportValidity();return}closeModal(d);d.remove();identity=null;void syncName().catch(()=>{});void flush();if(dialog?.open)void load()};
 f.oninput=()=>f.setCustomValidity("");d.addEventListener("cancel",e=>{if(first)e.preventDefault()});d.addEventListener("close",()=>{d.remove();if(identity===d)identity=null});
 (document.fullscreenElement||document.body).appendChild(d);openModal(d);
}
function makeDialog(){
 const d=document.createElement("dialog");dialog=d;d.className="sky-rank-modal";d.id="sky-rank-dialog";
 d.setAttribute("aria-label","全服排行榜");
 d.innerHTML=`
 <div class="sr-tabs"><button data-sr="chapter">章节榜</button><button data-sr="solo">单人</button><button data-sr="duo">双机 AI</button><button data-sr="progress">总榜</button><button data-sr="close" aria-label="关闭">×</button></div>
 <div class="sr-picker"><button data-sr="back" aria-label="上一项">‹</button><select data-sr="region" aria-label="选择章节"></select><select data-sr="level" aria-label="关卡"></select><b data-sr="scope"></b><button data-sr="forward" aria-label="下一项">›</button></div>
 <div class="sr-cols"><span>名次</span><span>飞行员</span><span data-sr="clears">通关</span><span>得分</span></div>
 <div data-sr="rows"></div>
 <div class="sr-pages"><button data-sr="retry" hidden>重试上传</button><button data-sr="prev" aria-label="上一页">‹</button><span data-sr="page"></span><button data-sr="next" aria-label="下一页">›</button><button data-sr="refresh">⟳ 刷新</button></div>
 <div data-sr="status" aria-live="polite"></div>
 <div data-sr="mine"></div>
 <section data-sr="summary" hidden><b data-sr="title"></b><div data-sr="mission"></div><div class="sr-metrics"><div><small data-sr="gradeLabel"></small><b data-sr="grade"></b></div><div><small>累计最佳得分</small><b data-sr="score"></b></div><div><small>全服总进度名次</small><b data-sr="rank"></b></div></div><div data-sr="upload"></div><button data-sr="continue" hidden>返回结算</button></section>`;
 const podium=new Image();podium.onload=()=>d.classList.add("podium");podium.src=new URL("art-v112/podium134.webp",assetRoot).href;
 for(const [id,by] of [["back",-1],["forward",1]])q(id).onclick=()=>{const picker=q(view==="chapter"?"region":"level");picker.selectedIndex+=by;picker.onchange()};
 (document.fullscreenElement||document.body).appendChild(d);
 cfg.worlds.forEach((name,i)=>q("region").add(new Option(String(i+1).padStart(2,"0")+" "+name,String(i+1))));
 q("region").onchange=()=>{stage=(Number(q("region").value)-1)*10+1;offset=0;void load()};
 for(const [i,n] of cfg.levels.entries()){const o=document.createElement("option");o.value=String(i+1);o.textContent=String(i+1).padStart(2,"0")+" "+n;q("level").appendChild(o)}
 for(const v of ["chapter","solo","duo","progress"])q(v).onclick=()=>{view=v;offset=0;void load()};
 q("level").onchange=()=>{stage=Number(q("level").value);offset=0;void load()};q("close").onclick=()=>closeModal(d);q("continue").onclick=()=>{const retry=settlement?.failed;closeModal(d);if(retry)cfg.retry?.()};
 q("prev").onclick=()=>{offset=Math.max(0,offset-50);void load()};q("next").onclick=()=>{offset+=50;void load()};q("refresh").onclick=()=>void load();q("retry").onclick=()=>void flush();
}
function summary(){
 if(!dialog?.open)return;
 const x=settlement;q("mine").hidden=!!x;q("summary").hidden=!x;q("continue").hidden=!x;q("title").textContent=x?(x.failed?"挑战结算 · 进度已保留":"战役总通关结算"):"全服排行榜";
 if(x){q("gradeLabel").textContent=x.failed?"挑战结果":"最终关评级";q("continue").textContent=x.failed?"继续挑战第"+x.level+"关":"返回结算 · 继续挑战";q("mission").textContent=x.mission+" · "+label(x.mode);q("grade").textContent=x.grade;q("score").textContent=String(x.score);q("rank").textContent=x.rank==null?"—":"第 "+x.rank+" 名";q("upload").textContent=x.status==="saved"?(x.rank==null?"已提交本次有效成绩 · 正在确认排名":"全服名次按云端已确认总进度计算"):x.status==="failed"?"成绩尚未确认 · 请重试上传":"正在提交全服成绩…"}
 q("retry").hidden=!Object.keys(queue).length;q("retry").textContent=posting?"上传中":"重试上传";q("retry").disabled=posting;
}
function row(r,progress){
 const line=document.createElement("div");line.className="sr-row"+(r.is_me?" sr-me":"");
 const a=document.createElement("b"),b=document.createElement("span"),c=document.createElement("strong");
 a.textContent=String(r.rank).padStart(2,"0");
 b.textContent=r.nickname+(r.is_me?"（我）":"");b.title=b.textContent;
 c.textContent=Number(r.score).toLocaleString("en-US");
 if([1,2,3].includes(Number(r.rank)))line.dataset.place=r.rank;
 line.append(a,b);
 if(progress){const n=document.createElement("em");n.textContent=r.cleared+"关";line.appendChild(n)}
 line.appendChild(c);return line;
}
async function load(){
 if(!dialog?.open)return;const id=++seq,m=mode(),isProgress=view==="progress"||view==="chapter";
 for(const v of ["chapter","solo","duo","progress"])q(v).classList.toggle("sr-active",view===v);
 q("region").hidden=view!=="chapter";q("region").value=String(chapter());q("rows").scrollTop=0;
 q("level").hidden=isProgress;q("level").value=String(stage);
 dialog.dataset.progress=String(isProgress);q("clears").hidden=!isProgress;
 const picker=q(view==="chapter"?"region":"level");
 q("back").hidden=q("forward").hidden=view==="progress";
 q("back").disabled=picker.selectedIndex<=0;q("forward").disabled=picker.selectedIndex>=picker.options.length-1;
 q("scope").textContent=view==="chapter"?"第 "+(chapter()*10-9)+"–"+chapter()*10+" 关":view==="progress"?"百关总榜  ·  第 1–100 关":"";
 q("page").textContent="第 "+(offset/50+1)+" 页";
 q("rows").replaceChildren();q("status").textContent="正在读取全服榜单…";q("mine").textContent="正在查询个人排名";q("prev").disabled=q("next").disabled=true;summary();
 try{
  const data=await request("list",m,{offset});if(id!==seq||!dialog?.open)return;
  const rows=Array.isArray(data.rows)?data.rows:[];
  q("status").textContent=isProgress?"通关数优先 · 每关仅计最高分（含失败）":"单关榜仅计通关成绩";
  if(rows.length<50)q("page").textContent=(offset/50+1)+" / "+(offset/50+1);
  const mine=q("mine"),me=data.me;
  mine.textContent="我的排名";
  const box=document.createElement("div"),place=document.createElement("b");
  place.textContent=me?"第 "+me.rank+" 名":"暂无上榜成绩";box.append(place);
  if(me){const detail=document.createElement("span");detail.textContent=(isProgress?me.cleared+"关 · ":"")+Number(me.score).toLocaleString("en-US")+"分";box.append(detail)}
  mine.append(box);
  if(!rows.length)q("rows").textContent=offset?"没有更多成绩":"暂无成绩，等你挑战！";
  for(const r of rows)q("rows").appendChild(row(r,isProgress));
  q("prev").disabled=offset===0;q("next").disabled=rows.length<50;
  if(settlement?.mode===m&&settlement.status==="saved"){settlement.rank=data.me?.rank??null;if(isProgress&&data.me)settlement.score=data.me.score;summary()}
 }catch{if(id!==seq||!dialog?.open)return;q("status").textContent="全服排行榜暂不可用 · 请刷新";q("mine").textContent="未能确认线上名次";q("prev").disabled=offset===0;}
}
function open(m=null,result=null){
 if(!name){editName(true);return}
 if(!dialog)makeDialog();settlement=result;if(!posting&&Object.keys(queue).length)void flush();const selected=m||"chapter";view=selected==="overall"?"progress":selected.split("-")[0];stage=view==="chapter"||view==="progress"?cfg.getLevel():Number(selected.split("-")[1]);offset=0;
 const parent=document.fullscreenElement||document.body;if(dialog.parentElement!==parent){closeModal(dialog);parent.appendChild(dialog)}
 openModal(dialog);summary();void load();
}
async function flush(){
 if(posting||!name||!Object.keys(queue).length)return;posting=true;summary();
 try{try{await syncName()}catch{}
  for(const [m,score] of Object.entries(queue)){
   try{await request("submit",m,{nickname:name,score});if(queue[m]===score){delete queue[m];persist()}if(settlement?.mode===m&&score>=settlement.score){settlement.status="saved";try{const d=await request("list",m,{offset:0});settlement.rank=d.me?.rank??null}catch{}}}
   catch{if(settlement?.mode===m)settlement.status="failed";continue}
  }
 }finally{posting=false;if(settlement?.mode==="overall"){settlement.status=Object.keys(queue).length?"failed":"saved";if(settlement.status==="saved")try{const data=await request("list","overall",{offset:0});settlement.rank=data.me?.rank??null}catch{}}summary();if(dialog?.open)void load()}
}
function grade(armor,base){const rate=(armor/4+base/5)/2;return rate>=.9?"S":rate>=.75?"A":rate>=.55?"B":"C"}
function recordResult(info){
 if(!name)return;
 const m=(info.won===false?"fail-":"")+info.mode+"-"+String(info.level).padStart(2,"0"),score=Math.max(0,Math.round(info.score));
 queue[m]=Math.max(Number(queue[m])||0,score);persist();
 void flush();
}
function recordWin(info){return recordResult({...info,won:true})}
function finishStage(info){
 if(!name)return;
 const result={mode:"overall",failed:true,level:info.level,mission:"第"+info.level+"关未通关 · 本局 "+Math.round(info.score)+" 分 · 已通关 "+info.cleared+"/"+cfg.levels.length,score:info.total,grade:"未通关",rank:null,status:Object.keys(queue).length?"uploading":"saved"};
 open("overall",result);void flush();
}
function finishCampaign(info){
 if(!name)return;
 const pending=Object.keys(queue).length;
 const result={mode:"overall",mission:"战役 "+info.cleared+"/"+cfg.levels.length+" 关完成",score:info.total,grade:grade(info.hp,info.base),rank:null,status:pending?"uploading":"saved"};
 open("overall",result);void flush();
}
function init(options){cfg=options;updateName();el("skyRankName").onclick=()=>editName(!name);el("skyRankOpen").onclick=()=>open();if(!name)editName(true);else{void syncName().catch(()=>{});void flush()}}
window.addEventListener("online",()=>{void syncName().catch(()=>{});void flush()});
window.SkyRank={init,recordWin,recordResult,finishStage,finishCampaign,settle:recordWin,open,editName,ready:()=>!!name,isBusy:()=>!!(posting||identity?.open||dialog?.open),grade};
})();

