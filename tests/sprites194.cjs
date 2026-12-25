// node tests/sprites194.cjs [campaign.html | mobile-offline/index.html] [optional comma-separated cases]
// Inject faults in an isolated page. Never contact the game, leaderboard or live saves.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');
const entry=process.argv[2]||'campaign.html',prefix=path.basename(entry);
const cases=(process.argv[3]||'normal,cold,resume,visible,context,silent,http,slow,prior,reverse,safari,solo,noapi,one,noisy,throws,denied,unreadable').split(',');
function setup({mode,home,initial}){
 let seed=222;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 if(home){
  const mm=window.matchMedia.bind(window);window.matchMedia=q=>q==='(display-mode: standalone)'?{matches:true,addEventListener(){}}:mm(q);
  Object.defineProperty(navigator,'standalone',{value:true})
 }
 localStorage.setItem('sky-vanguard.rank.v1.name','画面检查');
 localStorage.setItem('sky-vanguard.campaign.v1',JSON.stringify({selected:initial,unlocked:20,cleared:{10:{score:5000,bestTime:72}}}));
 const lost=new Set();
 const original=CanvasRenderingContext2D.prototype.drawImage;
 const info=window.checkDraw={cuts:0,skips:0,draws:0,reads:0,decodes:0};
 window.inject=()=>{
  for(const c of lost){c.getContext('2d').clearRect(0,0,c.width,c.height);if(mode==='context')c.dispatchEvent(new Event('contextrestored'))}
  if(mode==='resume')window.dispatchEvent(new Event('pageshow'));
  if(mode==='visible')document.dispatchEvent(new Event('visibilitychange'));
  return lost.size
 };
 if(mode==='noapi')Object.defineProperty(window,'createImageBitmap',{value:undefined});
 if(mode==='denied')window.createImageBitmap=async()=>{info.decodes++;throw Error('Bitmap unavailable')};
 const read=CanvasRenderingContext2D.prototype.getImageData;
 CanvasRenderingContext2D.prototype.getImageData=function(...args){
  if(this.canvas.width===12&&this.canvas.height===264){
   info.reads++;
   if(mode==='unreadable')throw Error('Pixel check unavailable')
  }
  return read.apply(this,args)
 };
 CanvasRenderingContext2D.prototype.drawImage=function(im,...args){
  if(im instanceof HTMLImageElement&&/\/(squadron|fortress|crowns)\.webp/.test(im.src)&&!this.canvas.isConnected&&args.length===8&&[144,112,180,208].includes(this.canvas.width)){
    lost.add(this.canvas);
    info.cuts++;
    if(mode==='throws'){info.skips++;throw new DOMException('Transient loss','InvalidStateError')}
    if(['cold','noapi','denied'].includes(mode)||mode==='one'&&info.cuts===1||mode==='noisy'&&info.cuts<=22){
     info.skips++;return
    }
  }
  if(this.canvas.isConnected&&lost.has(im))info.draws++;
  return original.call(this,im,...args)
 }
}
function hooks(){
 cloudEnabled=sound=musicOn=false;
 window.lab={
  ready:()=>worldArt.active&&bplus.masonry,
  afterLoss(){time+=3.05;draw()},
  start(n,duo){
   state='ready';recording=null;level=n;link=null;coopMode=duo;sound=musicOn=cloudEnabled=false;clearTouch();reset();state='play';$('overlay').style.display='none';modeUI();hud();draw()
  },
  runGate(){
   const q=jade.run.gate;p.x=q.x;p.y=q.y;
   for(let j=0;j<306;j++){time+=1/30;jade.tick(1/30);if(j%50===0)draw()}
   p.x=344;p.y=340;draw();return q.mode
  },
  inspect(){
   const game=()=>JSON.stringify([level,p.x,p.y,p.hp,base.x,base.y,base.hp,kills,ally?.hp,score,shots.length,foes.length,time]);
   const before=game();draw();const stable=game()===before;
   const tile=document.createElement('canvas');tile.width=tile.height=72;
   const a=tile.getContext('2d',{willReadFrequently:true});const alpha=[];
   for(let id=0;id<22;id++){
    a.clearRect(0,0,72,72);worldArt.preview(a,id,36,36,68);
    const pixels=a.getImageData(0,0,72,72).data;
    let count=0;for(let j=3;j<pixels.length;j+=4)if(pixels[j]>100)count++;
    alpha.push(count);
   }
   const read=(v,r)=>{
    const s=c.width/W;const data=c.getContext('2d').getImageData((v.x-r)*s,(v.y-r)*s,2*r*s,2*r*s).data;let count=0;
    for(let j=0;j<data.length;j+=4)if(data[j+3]>200)count++;return count
   };
   return {n:level,active:worldArt.active,art:alpha,opaque:[read(p,10),read(base,15)],stable,...checkDraw}
  }
 };
}
const src=fs.readFileSync(path.join(root,entry),'utf8').replace('function loop(t){',()=> '('+hooks.toString()+')();function loop(t){draw();requestAnimationFrame(loop);return;').replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();').replace(/<script src="sky-rank\.js[^>]+><\/script>/,'');
async function check(b,mode,home=true){
 const initial=mode==='prior'?20:mode==='reverse'?12:11,duo=mode!=='solo';
 const page=await b.newPage({viewport:home?{width:393,height:854}:{width:860,height:393},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'zh-CN',serviceWorkers:'block',userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'});
 const errors=[],failed=[],rows=[];page.on('pageerror',err=>errors.push(err.message));
 try{
 await page.addInitScript(setup,{mode,home,initial});
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),f=u.pathname.slice(1);
  if(u.origin!=='https://game.test')return r.abort();
  if(f===entry)return r.fulfill({contentType:'text/html; charset=utf-8',body:src});
  if(f.startsWith('art-v112/')){
   if(mode==='slow'&&/\/(squadron|fortress|crowns)\.webp$/.test(f))return new Promise(resolve=>setTimeout(resolve,1500)).then(()=>r.fulfill({path:path.join(root,f)}));
   if(mode==='http'&&f.endsWith('/squadron.webp')){failed.push(f);return r.fulfill({status:404,body:''})}
   return r.fulfill({path:path.join(root,f)})
  }
  return r.abort()
 });
 await page.goto('https://game.test/'+entry,{waitUntil:mode==='slow'?'domcontentloaded':'load'});
 await page.waitForFunction(()=>window.lab&&document.getElementById('battleStage').clientWidth>0,null,{timeout:4500});
 const inspect=async title=>{
  const q=await page.evaluate(()=>lab.inspect());rows.push({title,...q});
  if(process.env.SKY_SHOTS&&['a','gate','cleared'].includes(title))await page.screenshot({path:path.join(process.env.SKY_SHOTS,prefix+'-'+mode+'-'+title+'.png')})
 };
 const start=async n=>{await page.evaluate(([n,duo])=>lab.start(n,duo),[n,duo]);
  if(mode==='slow'&&n===11&&!rows.length){await page.waitForTimeout(250);await inspect('waiting')}
  if(mode!=='http')await page.waitForFunction(()=>lab.ready(),null,{timeout:4400});
  else await page.waitForTimeout(270)
 };
 await start(initial);if(initial!==11){await inspect('pre');await start(11)}
 await inspect('a');
 if(['resume','visible','context','silent'].includes(mode)){
   assert.equal(await page.evaluate(()=>inject()),22);
   if(mode==='silent')await page.evaluate(()=>lab.afterLoss());
   await inspect('cleared')
 }
 const gate=await page.evaluate(()=>lab.runGate());await inspect('gate');
 await start(12);await inspect('b');await start(11);await inspect('c');
 assert.deepEqual(errors,[]);assert.equal(gate,'play');assert.ok(rows.every(q=>q.stable));
 for(const r of rows){
  assert(r.opaque.every(x=>x>50),JSON.stringify(r));
  if(mode!=='http'&&r.title!=='waiting')assert(r.art.every(x=>x>180),JSON.stringify(r))
 }
 const end=rows.at(-1);
 if(mode==='http')assert.ok(failed.length&&rows.every(r=>!r.active));
 if(mode==='slow')assert(!rows[0].active&&end.active);
 if(mode==='normal')assert(end.draws>0&&end.reads>0&&end.reads<12);
 if(mode==='one')assert.equal(end.skips,1);
 if(['cold','throws','denied','noapi','noisy'].includes(mode))assert(end.skips>=22);
 if(mode==='denied')assert.equal(end.decodes,3,'retry once per source');
 if(mode==='unreadable')assert(end.reads>0&&end.draws===0);
 console.log('PASS',entry,mode,'skipped',end.skips,'checks',end.reads);
 }finally{await page.context().close()}
}
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--disable-extensions','--disable-background-networking']});let bad=0;try{for(const mode of cases)try{await check(b,mode,mode!=='safari')}catch(e){bad++;console.error(mode,e.message)}}finally{await b.close()}process.exitCode=bad})().catch(e=>{console.error(e);process.exitCode=1});
