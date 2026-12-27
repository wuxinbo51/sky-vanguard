// CHROMIUM_PATH=... node tests/profile214.cjs campaign.html
// Compare each revision separately on the same host. Each array reports
// mean / p95 / maximum. Timings include browser scheduling, not device FPS.
// Synthetic checkpoint history is isolated to the test browser context.
const fs=require('fs'),{chromium}=require('playwright'),{load,file}=require('./android189.cjs');
const html=fs.readFileSync(file,'utf8').replace('function loop(t){',`
window.runLevel=(n,ai=true)=>{
 sound=musicOn=cloudEnabled=false; clearDebrief();state='play';level=n;link=null;coopMode=ai;reset();clearTouch();$('overlay').style.display='none';modeUI();time=1.2;spawnCD=999;hud();draw();
};
window.tickonce=()=>{hud();draw();return [worldArt.active,bplus.masonry,walls.length,c.width,c.height,base.x,base.y]};
 window.bench=()=>{
  sound=musicOn=cloudEnabled=false;
  level=18;state='play';coopMode=true;reset();time=0;traceBegin();
  spawn(144);spawn(792);spawn(468);
  traceSaveAt=999;
  for(let i=0;i<600;i++){
   time=i*.21;traceCapture(true);
   for(let n=0;n<5;n++)traceEvent('wall_hit',{p:coord(p),team:'player',wall:'s'})
  }
  const full=JSON.stringify(recording);
  traceHistory=packHistory(Array.from({length:15},(_,i)=>({...JSON.parse(full),id:'last-'+i,result:'win'}))).all;
  const actual=JSON.parse(full);
  recording.frames=actual.frames.slice(0,1);recording.events=actual.events.slice(0,1);traceStore();const results=[];
  for(let j=1;j<=8;j++){
    time=j*15;const size=j*75;recording.frames=actual.frames.slice(0,size);recording.events=actual.events.slice(0,size*5);
    const at=performance.now();
    traceSaveAt=time;traceNext=0;traceCapture(false);
    results.push([j*15,Math.round((performance.now()-at)*10)/10,localStorage.getItem(TRACE_KEY)?.length])
  }
  return {full:full.length,results}
 }
window.runPerf=async(loops,caseId)=>{
 const now=()=>performance.now();let before=0,nRead=0,rs=0;
 const c2=CanvasRenderingContext2D.prototype,orig=c2.getImageData;
 c2.getImageData=function(...a){let t=now();nRead++;const d=orig.apply(this,a);rs+=now()-t;return d};
 const n=walls.find(w=>w.k==='b'&&!w.explosive),hp=n.hp;
 if(caseId==='burst')for(let i=0;i<25;i++)shots.push({x:162+i*19,y:165+i*5,vx:i*10,vy:384,team:'player',r:3,life:1});
 const mutation=new MutationObserver(()=>{});mutation.observe(document.getElementById('sky21'),{subtree:true,childList:true,attributes:true});
 const m={js:[],raf:[],hud:[],mut:[],render:[]};let count=0;
 for(let i=-8;i<loops;i++){
   await new Promise(r=>requestAnimationFrame(r));let t=now(),gap=t-before;before=t;
   time+=1/60;if(caseId==='wall')n.hp=i%2?1:2;
   const t1=now();hud();const t2=now();draw();const t3=now();
   let mutations=mutation.takeRecords().length;
   if(i>=0){m.js.push(t3-t);m.raf.push(gap);m.hud.push(t2-t1);m.render.push(t3-t2);m.mut.push(mutations);if(gap>25)count++}else{nRead=rs=0}
 }
 mutation.disconnect();n.hp=hp;shots=[];c2.getImageData=orig;
 return {caseId,loops,count,nRead,rs:+rs.toFixed(1),...Object.fromEntries(Object.entries(m).map(([k,a])=>{a.sort((x,y)=>x-y);return [k,[a.reduce((x,y)=>x+y)/a.length,a[Math.floor(a.length*.95)],a.at(-1)].map(x=>+x.toFixed(2))]}))};
};
function loop(t){if(state!=='ready')return;`).replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();').replace(/<script src="sky-rank\.js[^>]+><\/script>/,'');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--disable-accelerated-2d-canvas']});
try{
 const {p,close}=await load(b,'appleApp',file,{html,init:()=>{}});
 await p.waitForFunction(()=>window.runLevel!=null);
 await p.setViewportSize({width:854,height:393});await p.waitForTimeout(550);

 await p.evaluate(()=>runLevel(18));
 await p.waitForFunction(()=>{const r=tickonce();return r[0]&&r[1]});
 await p.waitForTimeout(900);
 console.log(file,await p.evaluate(()=>tickonce()));
 for(const key of ['calm','wall','burst'])console.log(JSON.stringify(await p.evaluate(key=>runPerf(120,key),key)));
 const sample=await p.evaluate(()=>bench());
 const timings=sample.results.map(a=>a[1]).sort((a,b)=>a-b);
 console.log(JSON.stringify({...sample,medianMs:(timings[3]+timings[4])/2}));
 await close()
}finally{await b.close()}})().catch(e=>{console.error(e.stack);process.exitCode=1})
