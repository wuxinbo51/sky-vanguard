// node tests/textures192.cjs. Inject faults only in this isolated browser. No network or saves.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const setup=()=>{
 let seed=123;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 window.qaCity={
  start(n,duo){
   level=n;state='ready';recording=null;sound=musicOn=cloudEnabled=false;coopMode=duo;seed=705;start();draw()
  },
  ready:()=>worldArt.active&&('bplus'===document.getElementById('battleStage').dataset.scene),
  snapshot(){
   const w=walls.find(w=>w.k==='b'&&!w.explosive);if(w)w.hp=1;
   const before=JSON.stringify([p.x,p.y,base.hp,score,walls,shots,p.hp,p.energy,ally?.hp]);
   for(let i=0;i<8;i++){time+=.055;draw()}
   const stable=before===JSON.stringify([p.x,p.y,base.hp,score,walls,shots,p.hp,p.energy,ally?.hp]);
   const sky=$('horizon'),out=document.createElement('canvas');out.width=78;out.height=36;const brush=out.getContext('2d');
   brush.drawImage(sky,0,0,78,36);const d=brush.getImageData(0,0,78,36).data;
   let holes=0,peak=0,light=0;
   for(let i=3;i<d.length;i+=4){holes+=d[i]<250;peak=Math.max(peak,d[i-1]);light+=d[i-2]>100}
   brush.clearRect(0,0,78,36);brush.drawImage(c,0,0,78,36);const f=brush.getImageData(0,0,78,36).data;
   const lost=walls.filter(o=>f[4*(78*Math.floor((o.y+18)/12)+Math.floor((o.x+18)/12))+3]<90).map(o=>[o.x,o.y,o.k]);
   return {level,state,stable,active:bplus.active,holes,peak,light,lost,walls:walls.length,skips:window.skips,face:document.getElementById('battleStage').clientWidth}
  }
 }
};
const testHook='('+setup.toString()+')();function loop(t){if(state==="play"){if(!qaCity.ready())draw();requestAnimationFrame(loop);return}';
const init=({mode,apple})=>{
 Object.defineProperty(navigator,'standalone',{value:apple});
 const orig=CanvasRenderingContext2D.prototype.drawImage;
 window.skips=0;window.bad=mode;
 const layers=new Set();
 CanvasRenderingContext2D.prototype.drawImage=function(im,...args){
  const n=im instanceof HTMLImageElement?im.src.split('/').pop():'';
  const terrain=n==='tiles190.webp',sky=['cloudsea190.webp','spires.webp','cloud1.webp','cloud2.webp'].includes(n);
  if(terrain||sky)layers.add(this.canvas);
  if((terrain||sky)&&['blank','persistent'].includes(window.bad)||terrain&&window.bad==='tiles'||sky&&window.bad==='sky'){
   window.skips++;return
  }
  return orig.call(this,im,...args)
 };
 if(mode==='persistent')Object.defineProperty(window,'createImageBitmap',{value:undefined});
 window.loseLayers=()=>{
  for(const c of layers)c.getContext('2d').clearRect(0,0,c.width,c.height);
  window.dispatchEvent(new Event('pageshow'))
 }
};
async function run(b,mobile,mode,apple){
 const entry=mobile?'mobile-offline/index.html':'campaign.html';
 const ctx=await b.newContext({viewport:apple?{width:353,height:768}:{width:826,height:400},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'zh-CN',serviceWorkers:'block',
  userAgent:apple?'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148':'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/139.0 Mobile Safari/537.36'});
 const p=await ctx.newPage(),errors=[];
 const html=fs.readFileSync(path.join(root,entry),'utf8').replace('function loop(t){',testHook).replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();');
 try{
  await p.addInitScript(init,{mode,apple});p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=u.pathname.slice(1);
   if(u.origin!=='https://preview.invalid')return r.abort();
   if(f===entry)return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
   if(f.startsWith('art-v112/')){
    if(mode==='404'&&f.endsWith('cloudsea190.webp'))return r.fulfill({status:404,body:''});
    return r.fulfill({path:path.join(root,f)})
   }return r.abort()
  });
  await p.goto('https://preview.invalid/'+entry,{waitUntil:'load',timeout:15000});
  await p.waitForFunction(()=>window.qaCity&&document.getElementById('battleStage').clientWidth>0,null,{timeout:5000});
  const check=async(active)=>{
   if(active)await p.waitForFunction(()=>qaCity.ready(),null,{timeout:6000});
   else await p.waitForTimeout(350);
   const s=await p.evaluate(()=>qaCity.snapshot());
   assert(s.state==='play'&&s.stable&&s.active===active&&s.holes===0&&s.peak>170&&s.light>30&&s.lost.length===0&&s.walls&&s.face>700,JSON.stringify({mode,s}));
   if(mode!=='normal'&&mode!=='404')assert(s.skips>0)
  };
  let count=0;
  for(const n of ['blank','normal'].includes(mode)?[1,2,3,4,5,6,7,8,9,10,11,2]:[2]){
   await p.evaluate(([n,duo])=>qaCity.start(n,duo),[n,n%2===0]);
   await check(n!==11&&mode!=='persistent'&&mode!=='404');count++;
   if(n===2&&count===2){
    await p.evaluate(()=>{loseLayers();qaCity.snapshot()});
    await check(true)
   }
   if(mode==='persistent'){
    await p.evaluate(()=>{window.bad='normal';document.dispatchEvent(new Event('visibilitychange'));qaCity.snapshot()});
    await check(true)
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',entry,apple?'portrait standalone':'landscape',mode,count)
 }finally{await ctx.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--disable-accelerated-2d-canvas','--disable-background-networking','--disable-extensions']});
 try{for(const mobile of [false,true])for(const mode of ['blank','normal','sky','tiles','persistent','404'])await run(b,mobile,mode,mode!=='normal'&&mode!=='tiles')}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
