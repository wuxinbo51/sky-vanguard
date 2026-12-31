/* Sky Vanguard: independent guest identity and server-confirmed rankings. */
(()=>{
"use strict";const assetRoot=new URL(location.pathname.includes("/mobile-offline/")?"../":"./",location.href);
const ENDPOINT="https://snipfqffnfhxiuehjxqh.supabase.co/functions/v1/sky-rank",PREFIX="sky-vanguard.rank.v1.";
const get=k=>{try{return localStorage.getItem(PREFIX+k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(PREFIX+k,v)}catch{}};

let token=get("token"),name=get("name")||"",cfg,dialog,identity,finale=null,seq=0,stage=1,offset=0;
let view="overall",scope="all",near=false,current=null,posting=false,renameDirty=get("rename")||"";
const modeKey=/^(fail-)?(solo|duo)-(0[1-9]|[1-9][0-9]|100)$/;
const existing=/^[a-f0-9]{64}$/.test(token||"");
const read=k=>{try{return JSON.parse(get(k))||{}}catch{return {}}};
const validEntry=([m,v])=>modeKey.test(m)&&Number.isSafeInteger(v)&&v>=0&&v<=9999999;
const queue=Object.fromEntries(Object.entries(existing?read('pending'):{}).filter(validEntry));
const confirmed=Object.fromEntries(Object.entries(existing?read('confirmed'):{}).filter(validEntry));
const backlog=new Set(Object.keys(queue));
let savedCount=0,updatedCount=0,notice="",timer=0,attempts=0;
if(!existing&&get("pending")){put('unassigned',get("pending"));put('pending','{}')}
if(!/^[a-f0-9]{64}$/.test(token||"")){try{token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");put("token",token)}catch{token=null}}
const clean=s=>Array.from(String(s||"").trim()).slice(0,12).join("");
const valid=s=>!!s&&!/[\x00-\x1f\x7f]/.test(s);
name=valid(clean(name))?clean(name):"";
const el=id=>document.getElementById(id);
const q=k=>dialog.querySelector('[data-sr="'+k+'"]');

const persist=()=>{
 if(get('token')!==token)return false;
 // Preserve pending highs from other tabs of the same guest.
 for(const [k,v] of Object.entries(read('pending')).filter(validEntry)){
  if(v>(confirmed[k]??-1)&&v>(queue[k]??-1))queue[k]=v;
 }
 put("pending",JSON.stringify(queue));
 return get("pending")===JSON.stringify(queue);
};
const num=x=>Number(x).toLocaleString("en-US");
const id2=x=>String(x).padStart(2,'0');
const keyOf=x=>(x.won===false?'fail-':'')+x.mode+'-'+id2(x.level);
const mode=()=>view==='overall'?'overall':view==='chapter'?'chapter-'+id2(Math.ceil(stage/10)):scope+'-'+id2(stage);
const node=(tag,value,style)=>{const n=document.createElement(tag);if(style)n.className=style;if(value!=null)n.textContent=value;return n};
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

/* Keep the launch art, safe areas and virtual landscape transform from the campaign. */
html dialog#sky-rank-dialog.sr301[open]{
 grid-template-rows:13% 13% 8% 47% 12% 7%;--cols:22% minmax(0,1fr) 16% 25%;
 padding-block:calc(.024 * var(--sky-logical-h)) calc(.032 * var(--sky-logical-h));
 color:#fff5de;--line:#b6cddb3e;--mint:#85f6df;
}
html dialog#sky-rank-dialog.sr301[data-progress=false]{--cols:22% minmax(0,1fr) 29%}
html dialog#sky-rank-dialog.sr301:before{top:0;mask-image:linear-gradient(90deg,transparent,#000 12% 88%,transparent),linear-gradient(#000 63%,transparent 90%);mask-composite:intersect;-webkit-mask-composite:source-in}
#sky-rank-dialog.sr301 .sr-tabs{font-size:1.13em}
#sky-rank-dialog.sr301 .sr-tabs button:not(:last-child){min-width:26%}
#sky-rank-dialog.sr301 .sr-picker{justify-content:space-between;gap:.36em}
#sky-rank-dialog.sr301 .sr-picker button{min-width:0;font-size:.88em;font-family:inherit;font-weight:700;line-height:1.1}
.sr-filters,.sr-select,.sr-network,.sr-pages>div{display:flex;align-items:center;height:100%;min-width:0}
#sky-rank-dialog.sr301 .sr-filters{gap:.24em;flex:none}
#sky-rank-dialog.sr301 .sr-filters button{color:#c2d9e4;padding-inline:.78em;height:79%;background:#24425860;border:1px solid #91b1c42a;border-radius:4px;white-space:nowrap}
#sky-rank-dialog.sr301 .sr-filters button.sr-active{background:linear-gradient(#28596a,#174151);color:#aafce9;border-color:#65c9cb99}
#sky-rank-dialog.sr301 .sr-select{justify-content:space-between;flex:1}
#sky-rank-dialog.sr301 .sr-select select{font-size:.94em;width:100%;max-width:none;letter-spacing:0;text-overflow:ellipsis;padding:0}
#sky-rank-dialog.sr301 .sr-select button{font:1.65em/1 Georgia;min-width:max(24px,1.1em);padding:0}
#sky-rank-dialog.sr301 [data-sr=count]{color:#bbd3e1;font-size:.88em}
#sky-rank-dialog.sr301 .sr-cols{color:#aac9dd;font:600 max(10px,.76em) system-ui;letter-spacing:.06em}
#sky-rank-dialog.sr301 .sr-cols span:first-child{padding:0;text-align:center}
#sky-rank-dialog.sr301 [data-sr=rows]{scroll-snap-type:y proximity;touch-action:auto}
#sky-rank-dialog.sr301 .sr-row{height:20%;min-height:20%;font-size:.96em;scroll-snap-align:start;border-bottom:1px solid var(--line)}
#sky-rank-dialog.sr301 .sr-row span{font-size:.99em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.5}
#sky-rank-dialog.sr301 .sr-row em{color:#aed0e3;font-size:.93em;font-style:normal}
#sky-rank-dialog.sr301 .sr-row strong{font-weight:700;color:#ffe3aa}
#sky-rank-dialog.sr301 .sr-row.sr-me :is(em,strong){color:var(--mint)}
#sky-rank-dialog.sr301 .sr-row b{padding:0;text-align:center}
#sky-rank-dialog.sr301 .sr-row[data-place] b{width:89%;margin:auto}
#sky-rank-dialog.sr301 .sr-pages{justify-content:space-between;position:relative;font-size:.91em;color:#ffdc99}
#sky-rank-dialog.sr301 .sr-pages>button{min-width:23%;position:static;padding:0;text-align:left;font-size:.95em}
#sky-rank-dialog.sr301 .sr-pages [data-sr=refresh]{text-align:right;position:static}
#sky-rank-dialog.sr301 [data-sr=page]{min-width:3.8em;text-align:center;color:#e8f4ff;font-variant-numeric:tabular-nums}
#sky-rank-dialog.sr301 [data-sr=status]{color:#b6cfdf;letter-spacing:0;font:500 max(10px,.74em)/1.24 system-ui}
#sky-rank-dialog.sr301 .sr-profile{position:absolute;left:var(--ui-side);bottom:4.5%;width:34%;background:linear-gradient(95deg,#04192cef,#071d32bb 70%,transparent);padding:.5em 0 .25em .84em;border-left:2px solid #e7bb70;text-shadow:0 2px 3px #061628;font:600 .94em/1.35 system-ui}
.sr-profile [data-sr=label]{color:#ffdb95;letter-spacing:.14em}
.sr-profile [data-sr=personal]{display:flex;align-items:baseline;gap:.63em;white-space:nowrap;padding:.1em 0 .25em}
.sr-profile b{font:700 1.27em Georgia,'Noto Serif CJK SC',serif;color:#fff1d2}
.sr-profile span{font-size:.92em;color:#dcf1ff}
.sr-profile [data-sr=target]{color:var(--mint);font-size:.91em}
#sky-rank-dialog.sr301 .sr-network{justify-content:flex-start;gap:.54em}
#sky-rank-dialog.sr301 .sr-network span{font-size:.78em;color:#b9d3e4;line-height:1.7}
#sky-rank-dialog.sr301 .sr-network button{position:static;color:#ffdc93;font-size:.88em;min-height:max(28px,2em);border-bottom:1px solid #ffd59780}
.sr-empty{display:grid;place-items:center;height:100%;color:#bdd0df;font-size:.92em}
#sky21 #s21debrief #skyRankDelta{max-width:100%;width:max-content;margin-top:.24em;padding:.26em .85em .32em .68em;background:linear-gradient(105deg,#031a32f5,#071932b8 88%,transparent);border-left:2px solid #f1ca82;color:#e0f2ff;font:600 min(1.68cqw,3.66cqh)/1.35 system-ui;text-align:left;text-shadow:0 1px 4px #000}
#skyRankDelta .sr-change{display:flex;gap:.65em;align-items:baseline;white-space:nowrap}
#skyRankDelta b{color:#ffe1a2;font-size:1.19em}
#skyRankDelta em{font-size:.9em;color:#8ff7de;font-style:normal}
#skyRankDelta small{display:block;color:#caeaff;font-size:.95em}
@media(prefers-reduced-motion:no-preference){
 #skyRankDelta b{animation:srRise .42s ease-out both}
 #skyRankDelta em{animation:srRise .47s .13s ease-out both}
 @keyframes srRise{from{opacity:.18;transform:translateY(.45em)}to{opacity:1;transform:translateY(0)}}
}
#skyRankDelta .sr-change{flex-wrap:wrap;row-gap:0}
#sky-rank-dialog.sr301 .sr-network{flex-wrap:wrap;row-gap:0}
#sky-rank-dialog.sr301 .sr-profile [data-sr=personal]{flex-wrap:wrap;row-gap:0}
#sky-rank-dialog.sr301 button:focus-visible{outline-offset:-2px}
`;document.head.appendChild(css);
function editName(first=!name){
 if(identity?.open)return;
 const d=document.createElement("dialog");identity=d;d.className="sky-rank-modal sr-identity";d.id="sky-rank-identity";
 d.innerHTML='<h2>'+(first?'飞行员登记':'修改飞行员昵称')+'</h2><p>1–12 字 · 昵称将在全服排行榜公开</p><form><input aria-label="飞行员昵称" maxlength="12" placeholder="输入你的昵称" autocomplete="off"><button type="button" data-act="random">随机昵称</button><button type="submit" class="sr-gold">'+(first?'进入大厅 ›':'保存昵称')+'</button><button type="button" data-act="cancel" '+(first?'hidden':'')+'>取消</button></form><p>无需注册 · 昵称确认后公开；同一浏览器入口保留身份与成绩</p>';
 const f=d.querySelector("input");f.value=name; if(first&&!name)try{f.value=clean(localStorage.getItem("sky-vanguard.offline.nickname")||"")}catch{}
 d.querySelector('[data-act="random"]').onclick=()=>{const names=["苍穹先锋","星际飞鹰","疾风队长","雷霆飞行员","银河猎手","破晓之翼"];f.value=names[Math.floor(Math.random()*names.length)]+Math.floor(10+Math.random()*90)};
 d.querySelector('[data-act="cancel"]').onclick=()=>closeModal(d);
 d.querySelector("form").onsubmit=e=>{e.preventDefault();if(!saveName(f.value)){f.setCustomValidity("请输入有效昵称");f.reportValidity();return}closeModal(d);d.remove();identity=null;void flush();if(dialog?.open)void load()};
 f.oninput=()=>f.setCustomValidity("");d.addEventListener("cancel",e=>{if(first)e.preventDefault()});d.addEventListener("close",()=>{d.remove();if(identity===d)identity=null});
 (document.fullscreenElement||document.body).appendChild(d);openModal(d);
}
// Only the original queue is automatic. The optional fallback cross-checks
// old score, result, mode and final frame locally. No replay or device ID is sent.
function localFallback(){
 const found={};
 if(!existing||!name)return found;
 try{
  const save=JSON.parse(localStorage.getItem('sky-vanguard.campaign.v1')||'{}');
  const records=JSON.parse(localStorage.getItem('sky-vanguard.playtest.v1')||'[]');
  for(const r of records){
   const x=r?.summary,win=r?.result==='win';
   if(!x||(!win&&r.result!=='lost')||!['solo','ai_duo'].includes(x.mode)||!Number.isInteger(x.level)||x.level<1||x.level>100)continue;
   const k=keyOf({won:win,mode:x.mode==='solo'?'solo':'duo',level:x.level});
   const fileScore=win?save[x.mode==='solo'?'cleared':'coopCleared']?.[x.level]?.score:save.failed?.[x.level];
   if(!validEntry([k,x.score])||fileScore!==x.score||x.score<=10000||r.frames?.at(-1)?.s!==x.score||x.score<=Math.max(confirmed[k]??-1,queue[k]??-1))continue;
   found[k]=x.score;
  }
 }catch{}
 return found;
}
let recoverable={};
function recover(){
 const items=localFallback(),n=Object.keys(items).length;
 if(!n){recoverable={};updateStatus();return}
 if(!confirm('本机有 '+n+' 项超过一万分的旧成绩，已核对关卡、模式和回放。确认是你用当前身份打出的成绩？将以「'+name+'」补传，云端只保留较高分。'))return;
 Object.assign(queue,items);Object.keys(items).forEach(m=>backlog.add(m));
 recoverable={};persist();attempts=0;void flush();
}
function target(me,rows,single=false){
 if(!me)return single?'通关本关即可上榜':'完成一场战斗即可上榜';
 const next=rows?.find(r=>r.rank===me.rank-1);
 if(!next){
  if(me.rank!==1)return '继续挑战个人最佳';
  if(single)return '本关领先 · 挑战个人最佳';
  if(!me.cleared)return '再战一次 · 争取首次通关';
  return me.cleared===100?'百关制霸 · 挑战更高分':'当前领先 · 挑战个人最佳';
 }
 const diff=next.cleared-me.cleared;
 if(diff>0)return '再通关 '+diff+' 关追平第 '+next.rank+' 名进度';
 if(next.score===me.score)return '与第 '+next.rank+' 名同分 · 再得分即可超越';
 return '距第 '+next.rank+' 名还差 '+num(next.score-me.score)+' 分';
}
function clearResult(){
 current=null;el('skyRankDelta')?.remove();
}
function report(x,msg,data){
 if(!x||x!==current)return;
 const anchor=el("s21rSave");if(!anchor)return;
 let box=el('skyRankDelta');
 if(!box){box=node('div');box.id='skyRankDelta';box.setAttribute('aria-live','polite');anchor.after(box)}
 box.replaceChildren();
 if(!data?.me){box.append(node('small',msg));return}
 const me=data.me,old=data.beforeRank,best=data.oldBest;
 let result=old==null?'首次上榜':me.rank<old?'▲ 上升 '+(old-me.rank)+' 名':'';
 if(data.improved?.includes(x.key)&&x.score===x.sent){
  if(best!=null&&x.score>best)result=x.won?'本关新高 +'+num(x.score-best):'挑战新高 +'+num(x.score-best);
  else if(x.won&&best==null&&old!=null&&!result)result='本模式首次通关';
 }else if(x.score<x.sent)result='已保留更高分';
 const row=node('div',null,'sr-change');
 row.append(node('span','百关总榜'),node('b',(old!=null&&me.rank!==old?'第 '+old+' → '+me.rank:'第 '+me.rank)+' 名'));
 if(result)row.append(node('em',result));
 box.append(row,node('small',target(me,data.nearby)));
}
function updateStatus(){
 if(!dialog?.open)return;
 const n=Object.keys(queue).length,extra=Object.keys(recoverable).length;
 q('retry').hidden=!n&&!renameDirty;q('retry').disabled=posting;
 q('retry').textContent=posting?'同步中':n?'补传 '+n+' 项':'重试改名';
 q('recover').hidden=!extra||n>0||posting;q('recover').textContent='找回 '+extra+' 项';
 q('sync').textContent=n||renameDirty?notice||'等待云端确认':savedCount?'旧成绩已核对 '+savedCount+' 项 · 更新 '+updatedCount+' 项':'';
}
function schedule(delay){
 clearTimeout(timer);
 timer=setTimeout(()=>{timer=0;void flush()},delay);
}
// Acknowledging an older request never removes a better result arriving in flight.
async function flush(){
 if(posting||!name||!token)return;
 if(get('token')!==token){notice=get('token')?'本机身份已变化，请重新打开':'本机存储不可用 · 暂未上榜';report(current,notice);updateStatus();return}
 clearTimeout(timer);timer=0;posting=true;notice='';updateStatus();
 const seen=new Set();let retry=false,offline=false,changed=false;
 try{
  if(renameDirty)try{await syncName();changed=true}catch{retry=true}
  for(;;){
   const x=current&&!current.acked&&queue[current.key]!=null?current:null;
   const keys=Object.keys(queue).filter(k=>!seen.has(k+':'+queue[k]));
   if(!keys.length)break;
   const one=x&&keys.includes(x.key);
   const batch=Object.fromEntries((one?[x.key]:keys.slice(0,24)).map(k=>[k,queue[k]]));
   for(const [k,v] of Object.entries(batch))seen.add(k+':'+v);
   if(one)x.sent=batch[x.key];
   const d=await request('sync','overall',{nickname:name,items:batch,focus:one?x.key:null});
   if(!d?.ok||!Array.isArray(d.accepted)||!Array.isArray(d.blocked))throw Error('missing confirmation');
   if(get('token')!==token)throw Error('changed identity');
   for(const [k,v] of Object.entries(batch)){
    if(d.accepted.includes(k)){
     changed=true;
     confirmed[k]=Math.max(confirmed[k]??-1,v);
     if(backlog.delete(k)){savedCount++;if(d.improved?.includes(k))updatedCount++}
     if(queue[k]===v)delete queue[k];
     if(one&&x===current){x.acked=true;report(x,'已同步 · 排名待刷新',d)}
     else if(current&&!current.acked&&current.key===k&&current.score<=v&&queue[k]==null){
      current.acked=true;report(current,'已合并本关最高分 · 查看全服榜');
     }
    }else if(d.blocked.includes(k)){
     notice='分数超出校验范围 · 已保留';if(one)report(x,notice);
    }else retry=true;
   }
   persist();put('confirmed',JSON.stringify(confirmed));updateStatus();
  }
 }catch{offline=retry=true;notice='上传未确认 · 等待重试'}
 finally{
  posting=false;
  if(retry){
   if(!notice)notice='等待云端确认';
   if(current&&!current.acked)report(current,current.durable?notice+' · 全服榜可补传':'未能保存 · 退出前请重试上传');
   if(++attempts<=5)schedule(offline?Math.min(60000,4000*2**(attempts-1)):3400);
  }else attempts=0;
  updateStatus();
  if(changed&&dialog?.open)void load();
 }
}
function recordResult(info){
 if(!name||!['solo','duo'].includes(info.mode))return;
 const k=keyOf(info),score=Math.round(info.score);
 if(!validEntry([k,score]))return;
 current={key:k,won:info.won!==false,score};
 queue[k]=Math.max(queue[k]??-1,score);
 const saved=persist();
 current.durable=saved;report(current,saved?'百关总榜 · 正在确认成绩':'存储不可用 · 正在尝试上传');
 attempts=0;void flush();
}
function makeDialog(){
 const d=dialog=node("dialog",null,"sky-rank-modal sr301");d.id="sky-rank-dialog";
 d.setAttribute("aria-label","全服排行榜");
 d.innerHTML=`
 <div class="sr-tabs"><button data-sr="overall">百关总榜</button><button data-sr="chapter">章节榜</button><button data-sr="stage">单关榜</button><button data-sr="close" aria-label="返回">×</button></div>
 <div class="sr-picker"><div class="sr-filters"><button data-sr="all">综合</button><button data-sr="solo">单人</button><button data-sr="duo">双机 AI</button></div>
 <div class="sr-select"><button data-sr="back" aria-label="上一项">‹</button><select data-sr="region" aria-label="章节"></select><select data-sr="level" aria-label="关卡"></select><button data-sr="forward" aria-label="下一项">›</button></div>
 <span data-sr="count"></span></div>
 <div class="sr-cols"><span>名次</span><span>飞行员</span><span data-sr="clears">通关</span><span>得分</span></div>
 <div data-sr="rows" tabindex="0" aria-label="全服排名"></div>
 <div class="sr-pages"><button data-sr="around">看我附近</button><div><button data-sr="prev" aria-label="上一页">‹</button><span data-sr="page"></span><button data-sr="next" aria-label="下一页">›</button></div><button data-sr="refresh">刷新</button></div>
 <div data-sr="status" aria-live="polite"></div>
 <aside class="sr-profile"><small data-sr="label"></small><div data-sr="personal"></div><div data-sr="target"></div>
 <div class="sr-network"><span data-sr="sync"></span><button data-sr="retry" hidden>重试上传</button><button data-sr="recover" hidden>找回</button></div></aside>`;
 const podium=new Image();podium.onload=()=>d.classList.add("podium");podium.src=new URL("art-v112/podium134.webp",assetRoot).href;
 cfg.worlds.forEach((n,i)=>q("region").add(new Option(id2(i+1)+' '+n,String(i+1))));
 cfg.levels.forEach((n,i)=>q("level").add(new Option(id2(i+1)+' '+n,String(i+1))));
 const reset=()=>{offset=0;near=false;void load()};
 for(const v of ['overall','chapter','stage'])q(v).onclick=()=>{
  view=v;if(v==='stage'&&scope==='all')scope=cfg.getMode();reset()
 };
 for(const v of ['all','solo','duo'])q(v).onclick=()=>{scope=v;reset()};
 for(const [id,by] of [['back',-1],['forward',1]])q(id).onclick=()=>{
  const pick=q(view==='chapter'?'region':'level');
  pick.selectedIndex+=by;pick.onchange();
 };
 q('region').onchange=()=>{stage=Number(q('region').value)*10-9;reset()};
 q('level').onchange=()=>{stage=Number(q('level').value);reset()};
 q('prev').onclick=()=>{offset=Math.max(0,offset-50);void load()};
 q('next').onclick=()=>{offset+=50;void load()};
 q('close').onclick=()=>closeModal(d);q('recover').onclick=recover;
 q('around').onclick=()=>{near=!near;offset=0;void load()};
 q('refresh').onclick=()=>void load();
 q('retry').onclick=()=>{attempts=0;void flush()};
 d.addEventListener('close',()=>{seq++});
}
function row(r,progress){
 const line=node('div',null,'sr-row'+(r.is_me?' sr-me':''));
 if([1,2,3].includes(r.rank))line.dataset.place=r.rank;
 const nick=node('span',r.nickname+(r.is_me?'（我）':''));
 nick.title=r.nickname;
 line.append(node('b',id2(r.rank)),nick);
 if(progress)line.append(node('em',r.cleared+' 关'));
 line.append(node('strong',num(r.score)));
 return line;
}
async function load(){
 if(!dialog?.open)return;
 const id=++seq,m=mode(),single=view==='stage',all=view==='overall',chapter=view==='chapter';
 const pick=q(chapter?'region':'level'),list=q('rows'),personal=q('personal');
 for(const v of ['overall','chapter','stage','all','solo','duo']){
  const active=scope===v||view===v;q(v).classList.toggle('sr-active',active);q(v).setAttribute('aria-pressed',String(active));
 }
 q('all').hidden=single;dialog.dataset.progress=String(!single);q('clears').hidden=single;
 q('region').hidden=!chapter;q('region').value=String(Math.ceil(stage/10));
 q('level').hidden=!single;q('level').value=String(stage);
 pick.parentElement.hidden=all;q('count').hidden=!all;q('count').textContent='';
 q('back').disabled=pick.selectedIndex<=0;q('forward').disabled=pick.selectedIndex>=pick.options.length-1;
 q('around').disabled=true;q('around').textContent=near?'看全榜':'看我附近';
 q('prev').disabled=q('next').disabled=true;q('page').textContent='—';
 q('label').textContent=finale&&all&&scope==='all'?'百关通关 · 终关 '+grade(finale.hp,finale.base)+' 级':'我的排名';
 list.replaceChildren();list.scrollTop=0;
 personal.textContent='正在确认名次…';q('target').textContent='';
 q('status').textContent='正在读取全服榜单…';updateStatus();
 try{
  const data=await request('list',m,{scope,offset});
  if(id!==seq||!dialog?.open)return;
  if(!Array.isArray(data.rows)||!Array.isArray(data.nearby)||!Number.isInteger(data.total))throw Error('invalid board');
  const me=data.me;
  if(near&&!me)near=false;
  const rows=near?data.nearby:data.rows;
  q('count').textContent='全服 '+num(data.total)+' 人';
  q('page').textContent=near?'我的附近':data.total<=50?(all?'第 1–100 关':'共 '+data.total+' 人'):(offset/50+1)+' / '+Math.ceil(data.total/50);
  q('prev').disabled=near||!offset;q('next').disabled=near||offset+50>=data.total;
  q('prev').style.visibility=q('next').style.visibility=near||data.total<=50?'hidden':'visible';
  q('around').disabled=!me||data.total<=5;
  q('around').textContent=near?'看全榜':'看我附近';
  q('around').style.visibility=data.total<=5||!me?'hidden':'visible';
  for(const r of rows)list.append(row(r,!single));
  if(!rows.length)list.append(node('div',single?'暂无通关成绩 · 等你首飞':'暂无成绩 · 等你首飞','sr-empty'));
  const range=chapter?'第 '+(Math.ceil(stage/10)*10-9)+'–'+(Math.ceil(stage/10)*10)+' 关 · ':'';
  q('status').textContent=single?'仅计本模式通关最高分 · 同分先达成者优先':range+'通关数优先 · 每关取通关最高分，未过取挑战最高分';
  personal.replaceChildren(node('b',me?'第 '+num(me.rank)+' 名':'暂未上榜'));
  if(me)personal.append(node('span',(single?'':me.cleared+' 关 · ')+num(me.score)+' 分'));
  q('target').textContent=!me&&chapter?'完成本章任意一局即可上榜':target(me,data.nearby,single);
 }catch{
  if(id!==seq||!dialog?.open)return;
  q('status').textContent='暂时无法读取全服榜单 · 请刷新';personal.textContent='名次待确认';
 }
}
function open(m=null,result=null){
 if(!name){editName(true);return}
 if(!dialog)makeDialog();
 finale=result;stage=cfg.getLevel();view='overall';scope='all';offset=0;near=false;
 if(m&&/^(duo|solo)-/.test(m)){view='stage';scope=m.split('-')[0];stage=Number(m.split('-')[1])}
 else if(m?.startsWith('chapter'))view='chapter';
 const parent=document.fullscreenElement||document.body;if(dialog.parentElement!==parent)parent.appendChild(dialog);
 recoverable=localFallback();
 openModal(dialog);void load();
 if(!posting&&(renameDirty||Object.keys(queue).length))void flush();
}
function grade(armor,base){const rate=(armor/4+base/5)/2;return rate>=.9?"S":rate>=.75?"A":rate>=.55?"B":"C"}
function init(options){
 cfg=options;updateName();
 el('skyRankName').onclick=()=>editName(!name);
 el('skyRankOpen').onclick=()=>open();
 if(!name)editName(true);else void flush();
}
const resume=()=>{if(name&&(Object.keys(queue).length||renameDirty)){attempts=0;void flush()}};
window.addEventListener("online",resume);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
const recordWin=x=>recordResult({...x,won:true});
window.SkyRank={init,recordWin,recordResult,clearResult,finishStage:()=>open(),finishCampaign:x=>open('overall',x),settle:recordWin,open,editName,ready:()=>!!name,isBusy:()=>!!(identity?.open||dialog?.open),grade};
})();
