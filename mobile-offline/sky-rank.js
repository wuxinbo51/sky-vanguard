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

/* Flight decorations. All measurements use the game's logical landscape viewport. */
.hc-crest{display:inline-block;flex:none;width:2.18em;aspect-ratio:1;background-repeat:no-repeat;background-size:300% 200%;vertical-align:middle;filter:drop-shadow(0 .09em .12em #0009);pointer-events:none}
.hc-crest[data-tier="0"],#sky21 #s21debrief #s21rMedals span i{background-image:url("${new URL('art-v112/medals303.webp',assetRoot).href}")}
#sky21 #s21overlay[data-home=flight] #skyHonors{padding:0 .4em 0 .24em;gap:.28em;color:var(--tint);border-bottom:1px solid #f6d88f70;line-height:1.2;background:linear-gradient(0deg,#071c3399,transparent)}
#sky21 #s21overlay[data-home=flight] #skyHonors .hc-crest{width:2.55em}
#sky21 #s21overlay[data-home=flight] #skyRankName{max-width:13cqw}
#sky21 #s21overlay[data-home=flight] #skyRankName:before{display:none}
#sky21 #s21overlay[data-home=flight] #skyRankLobby{gap:.7cqw}
#sky21 #s21overlay[data-home=flight] #skyRankName{display:block;text-overflow:ellipsis;white-space:nowrap;text-align:right}
html dialog#skyCareer{
 --w:var(--sky-logical-w,100vw);--h:var(--sky-logical-h,100dvh);--hu:min(calc(.01 * var(--w)),calc(.021 * var(--h)));
 position:fixed;inset:auto;left:var(--sky-center-x,50vw);top:var(--sky-center-y,50vh);margin:0;transform:translate(-50%,-50%);
 width:var(--w);height:var(--h);max-width:none;max-height:none;box-sizing:border-box;padding:calc(.046 * var(--h)) var(--ui-side,6vw);border:0;border-radius:0;
 color:#fef4da;background:radial-gradient(ellipse at 18% 12%,#1e4563,transparent 52%),linear-gradient(116deg,#061627,#0b263c 68%,#061323);
 font:500 clamp(10px,calc(1.82 * var(--hu)),29px)/1.35 'PingFang SC','Noto Sans CJK SC',system-ui;
 overflow:hidden;isolation:isolate;--hair:1px solid #9bbacc42;--hero:'Songti SC','STSong','Noto Serif CJK SC',serif;
}
html[data-virtual-landscape="1"] dialog#skyCareer{transform:translate(-50%,-50%) rotate(90deg)}
html dialog#skyCareer[open]{display:grid;grid-template-columns:33% 63%;gap:4%}
#skyCareer:before{content:"";position:absolute;inset:0 55% 0 0;background:linear-gradient(#02152670,#03132588 56%,#051729f5),url("${new URL('art-v112/skywin.webp',assetRoot).href}") 56% center/cover;mask-image:linear-gradient(90deg,#000 40%,transparent);z-index:-2}
#skyCareer button,#skyCareer select{appearance:none;font:inherit;cursor:pointer;border:none;box-shadow:none;background:none;color:inherit;padding:0;border-radius:0}
#skyCareer button:active{filter:brightness(1.3)}
#skyCareer button:focus-visible{outline:1px solid #ffe8ab;outline-offset:-2px}
#skyCareer .hc-left{display:grid;grid-template-rows:13% 49% 12% 9% 5% 9%;align-content:center;align-items:center;justify-items:center;min-height:0;text-align:center;text-shadow:0 .15em .6em #001023}
#skyCareer .hc-caption{font:700 1.25em var(--hero);display:flex;gap:.6em;align-items:center;white-space:nowrap;color:#ffe5ab}
.hc-caption i{width:2.3em;height:1px;background:linear-gradient(to right,transparent,#f0c46f);position:relative}
.hc-caption i:last-child{transform:scaleX(-1)}
.hc-caption i:after{content:"";position:absolute;right:0;top:-.13em;width:.3em;aspect-ratio:1;transform:rotate(45deg);background:#f5d391}
.hc-radiance{position:relative;height:100%;aspect-ratio:1;display:grid;place-items:center}
.hc-radiance:before,.hc-radiance:after{position:absolute;content:"";border-radius:50%;inset:3%;border:1px solid var(--tint);box-shadow:0 0 2em #fee19e26,inset 0 0 2em #f6e4b829;opacity:.5;z-index:-1}
.hc-radiance:after{inset:0;background:repeating-conic-gradient(var(--tint) 0deg .65deg,transparent .7deg 6deg);mask:radial-gradient(closest-side,transparent 88%,#000 90%);opacity:.58}
.hc-radiance .hc-crest:not([data-tier="1"]){width:102%}
.hc-radiance .hc-crest{width:116%;filter:drop-shadow(0 .55em .42em #001022bb) drop-shadow(0 0 .9em #ffecd132)}
#skyCareer [data-hc=name]{font:900 1.78em var(--hero);letter-spacing:.09em;color:var(--tint)}
#skyCareer [data-hc=condition]{font-size:.93em;color:#ffe8c3}
#skyCareer [data-hc=goal]{font-size:.88em;color:#dcf5ff}
.hc-meter{width:85%;height:.27em;background:#afcbe738;transform:skewX(-22deg);text-align:left}
.hc-meter i{display:block;background:linear-gradient(90deg,#c28740,#ffe6a0);height:100%;box-shadow:0 0 .4em #ffd6879c}
#skyCareer .hc-main{display:grid;grid-template-rows:14% 12% minmax(0,61%) 13%;min-height:0}
#skyCareer nav,.hc-total,#skyCareer footer,.hc-pick{display:flex;align-items:center;justify-content:space-between;gap:.6em;min-width:0}
#skyCareer nav{border-bottom:var(--hair)}
#skyCareer nav button{height:100%;width:35%;color:#b0cbde;font:700 1.3em var(--hero);letter-spacing:.06em}
#skyCareer nav button[aria-pressed=true]{color:#ffe2a1;background:linear-gradient(90deg,#ba8841,#ffffd4,#b78a3a) bottom/100% 2px no-repeat}
#skyCareer nav [data-hc=exit]{width:10%;font:300 2em Arial;color:#ffe4ae}
#skyCareer .hc-total{font-size:.92em;color:#b7d3e8}
#skyCareer .hc-total span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:bold;color:white}
#skyCareer [data-hc=stars]{color:#ffe3a3}
#skyCareer .hc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:4% 2.7%;min-height:0}
#skyCareer .hc-medal{position:relative;display:grid;grid-template-rows:60% 22% 18%;justify-items:center;align-items:center;padding:.16em .12em .35em;background:linear-gradient(170deg,#24455e70,#102b4150);border-block:1px solid #99cce430;clip-path:polygon(0 .68em,.68em 0,100% 0,100% calc(100% - .68em),calc(100% - .68em) 100%,0 100%)}
#skyCareer .hc-medal[aria-pressed=true]{background:linear-gradient(148deg,#b988414d,#092637 78%);border-block-color:#ffdf9ed9;box-shadow:inset 0 0 1em #efc98026}
#skyCareer .hc-medal .hc-crest{height:103%;width:auto;max-width:88%}
#skyCareer .hc-medal strong{font:800 1em var(--hero);white-space:nowrap}
#skyCareer .hc-medal small{color:#b6d4ec;font-size:.79em}
#skyCareer .hc-medal[data-state=locked] .hc-crest{filter:grayscale(.62) brightness(.85);opacity:.83}
#skyCareer .hc-medal[data-state=locked]:after{content:'';position:absolute;top:.38em;right:.48em;height:.52em;width:.66em;background:#aec5cf;border-radius:.09em;transform:translateY(.26em)}
#skyCareer .hc-medal[data-state=locked]:before{content:'';position:absolute;top:.40em;right:.59em;height:.32em;width:.44em;border:.10em solid #aec5cf;border-radius:50% 50% 0 0;box-sizing:border-box}
#skyCareer .hc-medal[data-state=wear] small{color:#ffdb83}
#skyCareer .hc-medal[data-state=won] small{color:#80e1d8}
#skyCareer footer{color:#bad4e9;font-size:.85em;white-space:nowrap}
#skyCareer footer button{height:100%;padding-inline:.32em;color:#ffdc95;font-size:1.12em;font-weight:bold}
#skyCareer .hc-stats{display:grid;grid-template-rows:20% 62% 18%;min-height:0}
#skyCareer .hc-pick button{flex:none;color:#b2ccdb;min-width:18%;height:86%;background:#214156;border:1px solid #7eb9de33;border-radius:.22em;font-size:.92em}
#skyCareer .hc-pick button[aria-pressed=true]{background:#175362;color:#aeffed;border-color:#56c7bd}
#skyCareer .hc-pick :is([data-hc=prev],[data-hc=next]){font:1.65em Georgia;height:100%;min-width:8%;background:none;color:#ffe5af;border:0}
#skyCareer .hc-pick select{width:100%;text-align:center;text-align-last:center;min-width:0;font-size:.95em;text-overflow:ellipsis;height:100%}
#skyCareer option{background:#092137}
#skyCareer .hc-scorecard{display:grid;grid-template-columns:repeat(3,1fr);align-items:center;text-align:center;background:linear-gradient(95deg,#03112355,#3459792b);border-block:var(--hair);margin-top:.4em}
.hc-scorecard>div:nth-child(3n+2){border-inline:var(--hair)}
.hc-scorecard strong,.hc-scorecard small{display:block;font-variant-numeric:tabular-nums}
.hc-scorecard strong{font:700 1.5em Georgia,'Songti SC',serif;color:#ffe2a6}
.hc-scorecard small{font-size:.85em;color:#bfdbed}
#skyCareer [data-hc=analysis]{align-self:center;text-align:center;color:#94f3de;font-size:.88em}
#sky21 #s21linkPanel[data-pair="1"] .link-team{grid-template-rows:1fr 14cqh;grid-template-columns:repeat(2,minmax(0,1fr))}
#sky21 #s21linkPanel .team-slot:has(.hc-room)>div{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;line-height:1.24;gap:0 .38em}
#sky21 #s21linkPanel .team-slot:has(.hc-room) b{display:block;max-width:none;text-overflow:ellipsis;overflow:hidden;margin:0}
#sky21 #s21linkPanel .team-slot:has(.hc-room) small{margin:0;font-size:.81em}
#sky21 #s21linkPanel .team-slot:has(.hc-room) .hc-room{grid-column:1/-1;display:flex;gap:.32em;align-items:center;font-size:.88em}
#sky21 #s21linkPanel .hc-room .hc-crest{width:1.95em;margin-block:-.13em}
#sky21 #s21linkPanel[data-pair="1"] .team-slot:has(.hc-room) .team-avatar{width:2.25em;padding:.04em .15em}
#sky21 #s21debrief .hc-result{display:flex;align-items:center;gap:.48em;width:max-content;max-width:100%;height:max(25px,8cqh);border:0;border-radius:0;box-shadow:none;background:linear-gradient(90deg,#031b30db,transparent);color:var(--tint);padding:0 .4em;font:700 min(1.79cqw,3.8cqh) var(--serif);text-shadow:0 1px 4px #031326;white-space:nowrap}
#sky21 #s21debrief .hc-result .hc-crest{width:min(5.6cqw,11cqh)}
#sky21 #s21debrief .hc-result span{font:600 .85em system-ui;color:#d4efff}
#sky21 #s21debrief .hc-earned{background:linear-gradient(105deg,#472a19db,#805622ce,transparent);border-left:2px solid #ffdd97}
#sky21 #s21debrief #skyRankDelta.hc-climb{border-color:#84ffdc;background:linear-gradient(108deg,#082839fa,#0f575bbd 72%,transparent);overflow:hidden;position:relative}
#sky-rank-dialog.sr301 .hc-pilot{display:flex;gap:.42em;align-items:center;min-width:0}
#sky-rank-dialog.sr301 .hc-pilot>div{min-width:0;line-height:1}
#sky-rank-dialog.sr301 .sr-row .hc-pilot span{display:block;line-height:1.26;font-size:.93em}
#sky-rank-dialog.sr301 .hc-pilot small{display:block;white-space:nowrap;font:500 max(9px,.68em)/1.1 system-ui;letter-spacing:.08em;color:var(--tint)}
#sky-rank-dialog.sr301 .hc-pilot .hc-crest{width:2em}
#sky-rank-dialog.sr301 .sr-row[data-place]{background:linear-gradient(92deg,var(--pod),transparent 98%);border-left:2px solid var(--stripe)}
#sky-rank-dialog.sr301 .sr-row[data-place="1"]{--pod:#a876243f;--stripe:#f4c367}
#sky-rank-dialog.sr301 .sr-row[data-place="2"]{--pod:#749ac12b;--stripe:#bad6ec}
#sky-rank-dialog.sr301 .sr-row[data-place="3"]{--pod:#bd764325;--stripe:#d59060}
#sky-rank-dialog.sr301 .sr-row.sr-me{background:linear-gradient(90deg,#126766aa,transparent);border-left-color:#8affdf}
#sky-rank-dialog.sr301 [data-sr=personal] .hc-crest{width:2.2em}
@media(prefers-reduced-motion:no-preference){
 .hc-radiance .hc-crest,.hc-earned .hc-crest{animation:hcArrive .46s ease-out both}
 .hc-radiance:after{animation:hcOrbit 52s linear infinite}
 #skyRankDelta.hc-climb:before,#sky-rank-dialog.sr301 .sr-row[data-place="1"]:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,#ffecc539 50%,transparent 60%);animation:hcGlint .85s .1s ease-out both}
 #sky-rank-dialog.sr301 .sr-row[data-place="1"]{position:relative;overflow:hidden}
 @keyframes hcArrive{0%{opacity:0;transform:translateY(.6em) scale(.84)}70%{transform:translateY(-.05em) scale(1.03)}100%{opacity:1;transform:none}}
 @keyframes hcOrbit{to{transform:rotate(360deg)}}
 @keyframes hcGlint{from{transform:translateX(-75%)}to{transform:translateX(75%)}}
}

#skyCareer footer [data-hc=sync]{padding-inline:0;font-size:1em;color:#ffe3a7}
#skyCareer footer [data-hc=sync]:disabled{font-weight:500;opacity:1;color:#bed6e6;cursor:default}
#sky21 #s21debrief .hc-result.hc-earned{position:relative;isolation:isolate;overflow:hidden;font-size:min(2.08cqw,4.25cqh);height:max(29px,9.2cqh);background:linear-gradient(102deg,#1a1316f0,#573921e8 62%,#11223375);border-block:1px solid #ffc86988;padding-right:.85em}
#sky21 #s21debrief .hc-result.hc-earned span{font-size:.78em;color:#fff0c6}
@media(prefers-reduced-motion:no-preference){
 #sky21 #s21debrief .hc-result.hc-earned:after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,#ffe4a560 50%,transparent 60%);animation:hcGlint 1.15s .35s ease-out both;pointer-events:none}
}
#skyCareer .hc-medal[data-state=locked][aria-pressed=true] .hc-crest{filter:saturate(.93);opacity:1}
#sky-rank-dialog.sr301 .hc-pilot .hc-crest:not([data-tier="0"]){width:2.22em}
#sky21 #s21linkPanel .hc-room .hc-crest:not([data-tier="0"]){width:2.15em;margin-block:-.24em}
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
// Permanent career marks. A pilot can win the same stage in both modes,
// but that stage contributes exactly once to each career milestone.
const titles=['新锐飞行员','云海先锋','王牌飞行员','苍穹骑士','星域统帅','神域征服者','苍穹传奇'];
const thresholds=[0,10,30,50,80,100,100];
const metal=['#b1d6e5','#ffe1aa','#9edfff','#92ffcf','#84bdff','#e5b4ff','#ffdb79'];
const regular=k=>modeKey.test(k)&&!k.startsWith('fail-');
const tier=(wins,stars)=>wins===100&&stars===100?6:thresholds.slice(0,6).filter(v=>wins>=v).length-1;
const validMark=v=>Array.isArray(v)&&v.length===2&&v[0]===4&&(v[1]===4||v[1]===5);
const atlas=new URL('art-v112/honors303.webp',assetRoot).href;
const personal=Object.fromEntries(Object.entries(read('skill303')).filter(([k,r])=>regular(k)&&r&&typeof r==='object'));
const aces=new Set(existing?Object.keys(read('aces303')).filter(regular):[]);
const marks=Object.fromEntries(Object.entries(existing?read('marks303'):{}).filter(([k,v])=>regular(k)&&validMark(v)));
let career=null,careerTab=0,preview=1,recordStage=1,recordMode='solo',lastTier=0,cloudState='',checking=false;
const profile=()=>cfg?.getProgress?.()||{};
function summary(online=false){
 const passed=new Set(),s=new Set();
 for(const k in confirmed)if(regular(k))passed.add(Number(k.split('-')[1]));
 for(const k of aces)if(confirmed[k]!==undefined)s.add(Number(k.split('-')[1]));
 if(!online){
  const p=profile();
  for(let n=1;n<=100;n++)for(const mode of ['solo','duo']){
   const k=mode+'-'+id2(n),saved=(mode==='solo'?p.cleared:p.coopCleared)?.[n];
   if(saved||personal[k]?.won)passed.add(n);
   if(personal[k]?.grade==='S'&&passed.has(n))s.add(n);
  }
 }
 return {passed,s,wins:passed.size,stars:s.size,tier:tier(passed.size,s.size)};
}
function publicTier(){return summary(true).tier}
function crest(n){
 const i=node('i',null,'hc-crest');i.dataset.tier=n;i.setAttribute('aria-hidden','true');
 if(n>0){
  i.style.backgroundImage='url("'+atlas+'")';
  i.style.backgroundPosition=(((n-1)%3)*50)+'% '+(n>3?100:0)+'%';
 }
 return i;
}
function showRoom(slot,index){
 const n=Number.isInteger(index)&&index>=0&&index<=6?index:0;
 const chip=node('strong',null,'hc-room');chip.style.color=metal[n];
 chip.append(crest(n),node('span',titles[n]));slot.append(chip);
}
function deadline(n,a){
 if(n===6)return a.stars===100?'百关全部取得 S 级':'还差 '+(100-a.stars)+' 关 S 级';
 return a.wins>=thresholds[n]?'已达成':'还差 '+(thresholds[n]-a.wins)+' 关';
}
function refreshHonor(){
 const btn=el('skyHonors');if(!btn||!cfg)return;
 const a=summary(),n=lastTier=a.tier;
 btn.replaceChildren(crest(n),node('span',n?titles[n]:'荣誉'));
 btn.title=titles[n]+' · 飞行荣誉与个人纪录';btn.style.setProperty('--tint',metal[n]);
 if(career?.open)paintCareer();
}
function combine(snapshot){
 if(!snapshot?.bests||!Array.isArray(snapshot.aces)||get('token')!==token)return false;
 for(const [m,s] of Object.entries(snapshot.bests).filter(validEntry))confirmed[m]=Math.max(s,confirmed[m]??-1);
 for(const m of snapshot.aces)if(regular(m)&&confirmed[m]!=null){aces.add(m);delete marks[m]}
 put('confirmed',JSON.stringify(confirmed));put('aces303',JSON.stringify(Object.fromEntries([...aces].map(m=>[m,1]))));
 put('marks303',JSON.stringify(marks));cloudState='已确认';
 if(career?.open||dialog?.open)recoverable=localFallback();
 refreshHonor();return true;
}
async function reconcile(){
 if(checking||!name||!token||get('token')!==token)return;
 checking=true;cloudState='核对中';
 try{
  const data=await request('career','overall');
  if(!combine(data))throw Error('incomplete snapshot');
  // Only retry S proof attached to a played victory or its own pending result.
  for(const k of Object.keys(marks))if(queue[k]==null&&confirmed[k]!=null)queue[k]=confirmed[k];
  if(Object.keys(queue).length&&!posting){persist();void flush()}
 }catch{cloudState='暂未连接'}
 finally{checking=false;if(career?.open)paintCareer()}
}
function setupHonor(){
 const btn=node('button');btn.id='skyHonors';btn.type='button';btn.setAttribute('aria-label','飞行荣誉与个人纪录');
 el('skyRankOpen').before(btn);btn.onclick=()=>openCareer(0);
 refreshHonor();
 if(existing&&name)void reconcile();
}
function takeRecord(info,x){
 const k=x.key,won=x.won,previous=lastTier;
 const stats={seconds:info.seconds,combo:info.combo,intercepts:info.intercepts,parries:info.parries,damage:info.damage};
 const best=personal[k]||{},g=grade(info.hp,info.base);
 let badge='';
 if(won){
  const r=personal[k]={...best,won:true};
  if(!best.grade||'SABC'.indexOf(g)<'SABC'.indexOf(best.grade))r.grade=g;
  if(g==='S'&&!aces.has(k)&&validMark([info.hp,info.base])){
   marks[k]=[info.hp,info.base];put('marks303',JSON.stringify(marks));
   if(best.grade!=='S')badge='首次 S 级';
  }
  for(const m of ['combo','intercepts','parries'])if(Number.isFinite(stats[m]))r[m]=Math.max(best[m]||0,stats[m]);
  if(Number.isFinite(stats.damage))r.clean=!!best.clean||stats.damage===0;
  r.defense=!!best.defense||info.base===5;
  if(!badge&&best.combo!=null&&stats.combo>best.combo)badge='连击新高 ×'+stats.combo;
  if(!badge&&best.seconds&&stats.seconds>0&&stats.seconds<best.seconds-.05)badge='提速 '+(best.seconds-stats.seconds).toFixed(1)+' 秒';
  if(stats.seconds>0)r.seconds=Math.min(best.seconds||Infinity,stats.seconds);
  r.score=Math.max(best.score||0,x.score);
  put('skill303',JSON.stringify(personal));
 }
 refreshHonor();
 const n=lastTier,up=won&&n>previous;
 let ribbon=el('hcResult');if(ribbon)ribbon.remove();
 const anchor=el('s21rSave');if(!anchor)return;
 ribbon=node('button',null,'hc-result');ribbon.id='hcResult';ribbon.type='button';
 ribbon.setAttribute('aria-label','查看飞行荣誉和本关纪录');
 ribbon.classList.toggle('hc-earned',up);ribbon.style.setProperty('--tint',metal[n]);
 const label=up?'解锁 · '+titles[n]:(n?titles[n]:'飞行纪录');
 ribbon.append(crest(n),node('strong',label),node('span',(up?'查看荣誉':badge||'本关纪录')+'  ›'));
 ribbon.onclick=()=>openCareer(up?0:1,info.level,info.mode);
 anchor.before(ribbon);
}
function syncStatus(){
 const a=summary(true),n=Object.keys(queue).length,old=Object.keys(recoverable).length;
 if(n)return '待补传 '+n+' 项 ›';
 if(old)return '云端 '+a.wins+' 关 · 找回 '+old+' 项 ›';
 if(cloudState==='暂未连接')return '暂未连接 · 重试 ›';
 return cloudState==='已确认'?'云端已确认 '+a.wins+' 关 · '+a.stars+' 关 S 级':cloudState||'本机存档';
}
const hx=k=>career.querySelector('[data-hc="'+k+'"]');
function makeCareer(){
 career=node('dialog',null,'sky-rank-modal hc-career');career.id='skyCareer';
 career.setAttribute('aria-label','飞行荣誉和单关纪录');
 career.innerHTML=`
 <div class="hc-left">
  <div class="hc-caption"><i></i> 飞 行 荣 誉 <i></i></div>
  <div class="hc-radiance" data-hc="crest"></div>
  <strong data-hc="name"></strong><div data-hc="condition"></div>
  <div class="hc-meter"><i data-hc="bar"></i></div><small data-hc="goal"></small>
 </div>
 <div class="hc-main">
  <nav><button data-hc="medals">荣誉殿堂</button><button data-hc="personal">单关纪录</button><button data-hc="exit" aria-label="关闭荣誉">×</button></nav>
  <div class="hc-total"><span data-hc="owner"></span><b data-hc="wins"></b><b data-hc="stars"></b></div>
  <div class="hc-grid" data-hc="grid"></div>
  <div class="hc-stats" data-hc="stats" hidden>
   <div class="hc-pick"><button data-hc="solo">单人</button><button data-hc="duo">双机 AI</button>
    <button data-hc="prev" aria-label="上一关">‹</button><select data-hc="stage" aria-label="选择纪录关卡"></select><button data-hc="next" aria-label="下一关">›</button></div>
   <div class="hc-scorecard" data-hc="values"></div><div data-hc="analysis"></div>
  </div>
  <footer><button data-hc="sync"></button><button data-hc="jump"></button></footer>
 </div>`;
 hx('exit').onclick=()=>closeModal(career);
 hx('medals').onclick=()=>{careerTab=0;paintCareer()};
 hx('personal').onclick=()=>{careerTab=1;paintCareer()};
 for(const m of ['solo','duo'])hx(m).onclick=()=>{recordMode=m;paintCareer()};
 cfg.levels.forEach((n,i)=>hx('stage').add(new Option(id2(i+1)+' '+n,String(i+1))));
 hx('stage').onchange=()=>{recordStage=+hx('stage').value;paintCareer()};
 hx('prev').onclick=()=>{recordStage=Math.max(1,recordStage-1);paintCareer()};
 hx('next').onclick=()=>{recordStage=Math.min(100,recordStage+1);paintCareer()};
 for(let n=1;n<=6;n++){
  const item=node('button',null,'hc-medal');item.dataset.number=n;
  item.append(crest(n),node('strong',titles[n]),node('small',n===6?'百关 S 级':'通关 '+thresholds[n]+' 关'));
  item.onclick=()=>{preview=n;paintCareer()};hx('grid').append(item)
 }
 hx('sync').onclick=()=>{
  if(Object.keys(queue).length||Object.keys(recoverable).length){closeModal(career);open();return}
  if(cloudState==='暂未连接')void reconcile();
 };
 hx('jump').onclick=()=>{
  if(careerTab){closeModal(career);open(recordMode+'-'+id2(recordStage));return}
  const a=summary(),missing=Array.from({length:100},(_,i)=>i+1).find(i=>a.passed.has(i)&&!a.s.has(i));
  if(!missing){careerTab=1;paintCareer();return}
  recordStage=missing;recordMode=profile().cleared?.[missing]||confirmed['solo-'+id2(missing)]!=null?'solo':'duo';careerTab=1;paintCareer()
 };
}
function openCareer(tab=0,n=cfg.getLevel(),m=cfg.getMode()){
 if(!career)makeCareer();
 careerTab=tab;recordMode=m==='duo'?'duo':'solo';recordStage=Math.min(100,Math.max(1,n));
 preview=summary().tier||1;
 const host=document.fullscreenElement||document.body;
 if(career.parentElement!==host)host.appendChild(career);
 recoverable=localFallback();paintCareer();openModal(career);
 if(cloudState!=='已确认')void reconcile()
}
function paintCareer(){
 const a=summary(),active=careerTab?(a.tier||1):preview,owned=active<=a.tier;
 const icon=hx('crest');
 if(icon.dataset.choice!==String(active)){
  icon.dataset.choice=active;icon.replaceChildren(crest(active))
 }
 career.style.setProperty('--tint',metal[active]);
 hx('name').textContent=titles[active];
 hx('condition').textContent=(owned?(active===a.tier?'当前佩戴':'永久拥有'):'尚未解锁')+' · '+(active===6?'百关 S 级':'通关 '+thresholds[active]+' 关');
 const t=owned?Math.min(6,a.tier+1):active;
 hx('bar').style.width=Math.min(100,(t===6?a.stars:a.wins)*100/thresholds[t])+'%';
 hx('goal').textContent=a.tier===6?'百关全部取得 S 级':titles[t]+' · '+deadline(t,a);
 hx('owner').textContent=name;hx('wins').textContent='通关 '+a.wins+' / 100';hx('stars').textContent='S 级 '+a.stars+' / 100';
 hx('grid').hidden=!!careerTab;hx('stats').hidden=!careerTab;
 for(const [i,k] of ['medals','personal'].entries())hx(k).setAttribute('aria-pressed',String(careerTab===i));
 for(const item of hx('grid').children){
  const i=+item.dataset.number;
  item.dataset.state=i===a.tier?'wear':i<a.tier?'won':'locked';
  item.setAttribute('aria-pressed',String(active===i));
  item.lastElementChild.textContent=i===a.tier?'佩戴中':i<a.tier?'已获得':i===6?'百关 S 级':'通关 '+thresholds[i]+' 关';
 }
 hx('sync').textContent=syncStatus();
 hx('sync').disabled=!Object.keys(queue).length&&!Object.keys(recoverable).length&&cloudState!=='暂未连接';
 hx('jump').textContent=careerTab?'查看单关榜 ›':a.wins>a.stars?'查找未获 S 关卡 ›':'查看纪录 ›';
 if(!careerTab)return;
 const k=recordMode+'-'+id2(recordStage),r=personal[k]||{};
 const c=profile()[recordMode==='solo'?'cleared':'coopCleared']?.[recordStage];
 const score=Math.max(c?.score??-1,confirmed[k]??-1,r.score??-1);
 const time=Math.min(r.seconds||Infinity,c?.bestTime||Infinity),g=aces.has(k)?'S':r.grade;
 hx('stage').value=String(recordStage);hx('prev').disabled=recordStage<=1;hx('next').disabled=recordStage>=100;
 for(const m of ['solo','duo'])hx(m).setAttribute('aria-pressed',String(m===recordMode));
 const values=hx('values');values.replaceChildren();
 for(const [label,value] of [['通关最高分',score>=0?num(score):null],['最佳评级',g],['最快通关',Number.isFinite(time)?time.toFixed(1)+' 秒':null],
 ['最高连击',r.combo],['最多拦截',r.intercepts],['最多冲刺反击',r.parries]]){
  const cell=node('div');cell.append(node('strong',value??'—'),node('small',label));values.append(cell)
 }
 const feats=[r.clean?'无伤飞行':'',r.defense?'完美防守':''].filter(Boolean);
 hx('analysis').textContent=score<0?'本模式尚未通关 · 通关后记录最佳表现':g==='S'?'已获 S 级'+(feats.length?' · '+feats.join(' · '):' · 挑战更快通关'):(g?'冲击 S 级':'暂无评级')+' · 结算时满甲、基地至少 4 点';
}
// Only the original queue is automatic. The optional fallback cross-checks
// old score, result, mode and final frame locally. No replay or device ID is sent.
function localFallback(restoreGrades=false){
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
   if(!validEntry([k,x.score])||fileScore!==x.score||r.frames?.at(-1)?.s!==x.score)continue;
   const gradeMissing=win&&validMark([x.hp,x.base])&&!aces.has(k)&&!marks[k];
   if(queue[k]!=null&&queue[k]>=x.score||!gradeMissing&&x.score<=(confirmed[k]??-1))continue;
   if(restoreGrades&&win&&validMark([x.hp,x.base]))marks[k]=[x.hp,x.base];
   found[k]=x.score;
  }
 }catch{}
 return found;
}
let recoverable={};
function recover(){
 const items=localFallback(),n=Object.keys(items).length;
 if(!n){recoverable={};updateStatus();return}
 if(!confirm('本机有 '+n+' 项待核对的旧成绩，已核对关卡、模式和回放。确认是你用当前身份打出的成绩？将以「'+name+'」补传，云端只保留较高分。'))return;
 localFallback(true);put("marks303",JSON.stringify(marks));Object.assign(queue,items);Object.keys(items).forEach(m=>backlog.add(m));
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
 current=null;el('skyRankDelta')?.remove();el('hcResult')?.remove();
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
 const rising=old!=null&&old>me.rank;
 box.classList.toggle('hc-climb',rising);
 if(rising){
  row.firstElementChild.textContent='总榜';
  if(result.startsWith('▲'))row.lastElementChild.textContent='超越 '+(old-me.rank)+' 人';
 }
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
   const proofs=Object.fromEntries(Object.keys(batch).filter(k=>marks[k]).map(k=>[k,marks[k]]));
   const d=await request('sync','overall',{nickname:name,items:batch,focus:one?x.key:null,honors:true,marks:proofs});
   if(!d?.ok||!Array.isArray(d.accepted)||!Array.isArray(d.blocked))throw Error('missing confirmation');
   if(get('token')!==token)throw Error('changed identity');
   if(!combine(d))throw Error('missing career');
   for(const [k,v] of Object.entries(batch)){
    if(d.accepted.includes(k)){
     changed=true;
     confirmed[k]=Math.max(confirmed[k]??-1,v);
     if(backlog.delete(k)){savedCount++;if(d.improved?.includes(k))updatedCount++}
     if(queue[k]===v&&!marks[k])delete queue[k];
     if(marks[k])retry=true;
     if(one&&x===current&&!marks[k]){x.acked=true;report(x,'已同步 · 排名待刷新',d)}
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
  if(career?.open)paintCareer();
  if(changed&&dialog?.open){recoverable=localFallback();void load()}
 }
}
function recordResult(info){
 if(!name||!['solo','duo'].includes(info.mode))return;
 const k=keyOf(info),score=Math.round(info.score);
 if(!validEntry([k,score]))return;
 current={key:k,won:info.won!==false,score};
 takeRecord(info,current);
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
 q('refresh').onclick=()=>{void load();void reconcile()};
 q('retry').onclick=()=>{attempts=0;void flush()};
 d.addEventListener('close',()=>{seq++});
}
function row(r,progress){
 const line=node('div',null,'sr-row'+(r.is_me?' sr-me':''));
 if([1,2,3].includes(r.rank))line.dataset.place=r.rank;
 const nick=node('span',r.nickname);
 nick.title=r.nickname;
 const n=tier(r.wins??0,r.stars??0),pilot=node('div',null,'hc-pilot');
 const words=node('div');words.append(nick,node('small',(r.is_me?'我 · ':'')+titles[n]));
 pilot.append(crest(n),words);pilot.style.setProperty('--tint',metal[n]);
 line.append(node('b',id2(r.rank)),pilot);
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
  const data=await request('list',m,{scope,offset,honors:true});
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
  if(me){
   const n=tier(me.wins??0,me.stars??0);
   if(n)personal.prepend(crest(n))
  }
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
 cfg=options;updateName();setupHonor();
 el('skyRankName').onclick=()=>editName(!name);
 el('skyRankOpen').onclick=()=>open();
 if(!name)editName(true);else void flush();
}
const resume=()=>{if(name&&(Object.keys(queue).length||renameDirty)){attempts=0;void flush()}else if(cloudState!=='已确认')void reconcile()};
window.addEventListener("online",resume);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
const recordWin=x=>recordResult({...x,won:true});
window.SkyRank={init,publicTier,showRoom,refreshHonor,recordWin,recordResult,clearResult,finishStage:()=>open(),finishCampaign:x=>open('overall',x),settle:recordWin,open,editName,ready:()=>!!name,isBusy:()=>!!(identity?.open||dialog?.open||career?.open),grade};
})();
