// Offline integration checks. Use CHROMIUM_PATH for an existing Chromium build.
// Usage: node tests/android189.cjs [campaign.html] [old-campaign.html]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const file=process.argv[2]||'campaign.html',before=process.argv[3];
const mobile=file.includes('mobile-offline'),root=path.resolve(__dirname,'..');
const entry=mobile?'/mobile-offline/index.html':'/campaign.html';
const android='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const ios='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const origin='https://game.test';
const shot=async(p,name)=>{if(process.env.SKY_SHOTS)await p.screenshot({path:path.join(process.env.SKY_SHOTS,name+'.png')})};
const tap=async(p,id)=>p.locator('#'+id).tap({timeout:8000});
async function load(b,mode,src=file,fixture){
 const apple=mode.startsWith('apple'),app=mode.endsWith('App');
 const p=await b.newPage({viewport:{width:393,height:app?854:715},screen:{width:393,height:854},isMobile:true,hasTouch:true,userAgent:apple?ios:android});
 p.setDefaultTimeout(9000);
 let failedPlate=false;
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.origin!==origin)return route.abort();
  if(fixture&&u.pathname===entry)return route.fulfill({contentType:'text/html',body:fixture.html});
  if(mode==='legacy'){
   if(/sky(hall|logo|actions)\.webp$/.test(u.pathname))return route.abort();
   if(u.pathname.endsWith('/tiles190.webp')&&!failedPlate){failedPlate=true;return route.abort()}
   if(u.pathname===entry){
    const html=fs.readFileSync(src,'utf8').replace(/(?<!webkit-)(?<![(])\bmask[-\w]*:[^;}]+/g,'');
    return route.fulfill({contentType:'text/html',body:html})
   }
  }
  const f=path.resolve(root,u.pathname===entry?src:'.'+u.pathname);
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
  return route.fulfill({path:f})
 });
 await p.addInitScript(({mode,app,apple})=>{
  localStorage.setItem('sky-vanguard.rank.v1.name','画面检查');
  const lab=window.lab={requests:[],locks:[],unlocks:0,links:[],taps:[]};
  const mm=window.matchMedia.bind(window);
  if(app&&mode!=='appleLateApp'){
   window.matchMedia=q=>q==='(display-mode: standalone)'?{matches:true,addEventListener(){}}:mm(q);
   if(apple)Object.defineProperty(navigator,'standalone',{value:true})
  }
  if(mode==='legacy')Object.defineProperty(HTMLImageElement.prototype,'decode',{value:undefined});
  const native=Element.prototype.requestFullscreen;
  if(mode==='embedded')Object.defineProperty(document,'fullscreenEnabled',{value:false});
  Element.prototype.requestFullscreen=function(opts){
   lab.requests.push([this.tagName,opts?.navigationUI,navigator.userActivation.isActive]);
   if(mode==='denied')return Promise.reject(new DOMException('Denied','NotAllowedError'));
   if(mode==='throw')throw Error('Unsupported');
   return native.call(this,opts)
  };
  // Chromium accepts real fullscreen requests. Only orientation locking is simulated.
  screen.orientation.lock=async how=>{
   lab.locks.push([how,!!document.fullscreenElement]);
   if(mode==='portrait')throw new DOMException('Unsupported','NotSupportedError')
  };
  screen.orientation.unlock=()=>lab.unlocks++;
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>lab.links.push(t)}});
  document.addEventListener('pointerdown',e=>lab.taps.push(e.target.id),true)
 },{mode,app,apple});
 if(fixture)await p.addInitScript(fixture.init);
 await p.goto(origin+entry+'?build=test',{waitUntil:'load'});
 // A home-screen launch can report standalone after the first render.
 if(mode==='appleLateApp'){
  await p.evaluate(()=>{Object.defineProperty(navigator,'standalone',{value:true});window.dispatchEvent(new Event('pageshow'))});
  await p.waitForFunction(()=>document.documentElement.dataset.skyStatus==='1')
 }
 if(!apple||!app)await p.locator('#s21soloMode').waitFor({state:'visible'});
 return {p,close:async()=>{assert.deepEqual(errors,[]);await p.context().close()}}
}
async function checkFrame(p,w,h){
 await p.waitForFunction(([w,h])=>{
  const r=document.getElementById('sky21').getBoundingClientRect();
  return Math.abs(r.width-w)<1&&Math.abs(r.height-h)<1&&document.documentElement.dataset.virtualLandscape===(w<h?'1':'0')
 },[w,h]);
 const data=await p.evaluate(()=>{
  const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.x,r.y,r.right,r.bottom]};
  const ids=['sky21','visibleViewport','s21fire','s21dash','s21height','s21heal','s21repair','s21turret','s21joy','s21exit','s21pause','battleStage'];
  return Object.fromEntries(ids.map(k=>[k,rect(k)]))
 });
 for(const [id,[x,y,r,b]] of Object.entries(data)){
  assert(x>=-1&&y>=-1&&r<=w+1&&b<=h+1&&r>x&&b>y,id+' clipped '+JSON.stringify([w,h,x,y,r,b]))
 }
 return data
}
async function turn(p,w,h){
 await p.setViewportSize({width:w,height:h});return checkFrame(p,w,h)
}
async function play(p,mode='solo'){
 await tap(p,'s21'+mode+'Mode');
 await p.locator('#battleStage[data-scene=bplus]').waitFor();
 await p.locator('#s21overlay').waitFor({state:'hidden'})
}
async function checkPause(p,label){
 await tap(p,'s21pause');
 await p.locator('#s21androidFull').waitFor();
 assert.equal(await p.locator('#s21androidFull').innerText(),label);
 const overlap=await p.evaluate(()=>{
  const a=document.getElementById('s21androidFull').getBoundingClientRect(),b=document.getElementById('openPads').getBoundingClientRect();
  return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
 });
 assert(!overlap)
}
// Compare actual pixels instead of accepting a painted placeholder or a loaded <img>.
async function legacy(b){
 const {loadImage,createCanvas}=require('@napi-rs/canvas');
 const read=async mode=>{
  const {p,close}=await load(b,mode);
  await p.setViewportSize({width:826,height:400});
  await p.waitForFunction(()=>document.documentElement.style.getPropertyValue('--sky-logical-w')==='826px');
  await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(360);
  const canvas=createCanvas(826,400),g=canvas.getContext('2d');
  g.drawImage(await loadImage(await p.screenshot({animations:'disabled'})),0,0);
  await shot(p,'hangar-'+mode);
  const data=g.getImageData(0,0,826,400).data;
  let bright=0;
  for(let y=72;y<280;y++)for(let x=290;x<730;x++)if(data[(y*826+x)*4]>175)bright++;
  assert(bright>12000,'missing hangar cockpit');
  if(mode==='legacy'){
   await play(p);await checkFrame(p,826,400);
   assert(await p.evaluate(()=>document.getElementById('s21canvas').style.transform.startsWith('matrix3d(')))
  }
  await close();return data
 };
 const reference=await read('native'),lost=await read('legacy');
 let different=0;
 for(let i=0;i<reference.length;i+=4)if(Math.abs(lost[i]-reference[i])>20)different++;
 assert(different<120,'unexpected differences in masked artwork: '+different);
 console.log('legacy Android lobby pixels OK, missing decode() and transient combat atlas failure recovered')
}
async function fullscreen(b,mode){
 const {p,close}=await load(b,mode);
 await checkFrame(p,393,mode==='androidApp'?854:715);
 assert.deepEqual(await p.evaluate(()=>lab.requests),[]);
 await play(p,mode==='portrait'?'ally':'solo');
 await p.waitForFunction(()=>document.fullscreenElement===document.documentElement&&lab.locks.length===1);
 const lab=await p.evaluate(()=>window.lab);
 assert.deepEqual(lab.requests,[['HTML','hide',true]]);
 assert.deepEqual(lab.locks,[['landscape',true]]);
 await turn(p,393,854);
 if(mode!=='portrait')await turn(p,854,393);
 if(mode==='androidApp'){
  for(let j=0;j<2;j++){
   await turn(p,393,854);await turn(p,854,393)
  }
 }
 await shot(p,mode+'Battle');
 await checkPause(p,'退出全屏');await shot(p,mode+'Pause');
 await tap(p,'s21androidFull');
 await p.waitForFunction(()=>!document.fullscreenElement&&lab.unlocks===1);
 await turn(p,393,715);
 await tap(p,'s21start');
 await tap(p,'s21fire');
 assert.equal(await p.evaluate(()=>lab.requests.length),1);
 if(mode==='androidApp'){
  await checkPause(p,'进入全屏');
  await tap(p,'s21androidFull');await tap(p,'s21start')
 }else await tap(p,'s21full');
 await p.waitForFunction(()=>document.fullscreenElement&&lab.locks.length===2);
 await p.evaluate(()=>document.exitFullscreen());
 await p.waitForFunction(()=>lab.unlocks===2);
 await tap(p,'s21exit');
 await play(p);
 assert.equal(await p.evaluate(()=>lab.requests.length),2);
 await close();console.log(mode,'fullscreen, pause, manual toggle, system exit, no forced re-entry OK')
}
async function fallback(b,mode){
 const {p,close}=await load(b,mode);
 await play(p);const view=await checkFrame(p,393,715);
 assert.equal(await p.evaluate(()=>lab.locks.length),0);
 assert.equal(await p.evaluate(()=>lab.requests.length),mode==='embedded'?0:1);
 assert(Math.abs(view.s21fire[3]-652)<2&&Math.abs(view.s21joy[1]-30)<2,JSON.stringify(view));
 await tap(p,'s21fire');await checkPause(p,'复制网址');await shot(p,mode+'Pause');
 assert.equal(await p.evaluate(()=>lab.links.length),0);
 await tap(p,'s21androidFull');assert.deepEqual(await p.evaluate(()=>lab.links),[origin+entry]);
 assert((await p.locator('#s21androidHelp').innerText()).includes('已复制'));
 await tap(p,'s21start');
 if(mode==='embedded'){
  for(const [w,h] of [[393,762],[360,640],[640,286],[915,412],[412,915],[393,715]])await turn(p,w,h);
  await p.evaluate(()=>{document.documentElement.style.setProperty('--sky-status','52px');window.dispatchEvent(new Event('resize'))});
  await p.waitForFunction(()=>document.documentElement.style.getPropertyValue('--sky-clear')==='58px');
  const inset=await checkFrame(p,393,715);
  assert(inset.s21joy[1]>=57&&inset.s21fire[3]<625);
  await tap(p,'s21fire')
 }
 await close();console.log(mode,'fallback, touch controls and clean URL OK')
}
async function appleCheck(b,mode,source){
 const {p,close}=await load(b,mode,source);
 if(mode.endsWith('App')){
  // Spoofing iOS standalone in Chromium can yield a zero-sized grid even
  // on 0.18.8. Compare layouts, but never call this a Safari run.
  // Allow both deferred startup corrections (380ms and 1150ms) to settle.
  await p.waitForTimeout(1450)
  const cold=await p.evaluate(()=>['sky21','battleStage','s21soloMode','s21fire'].map(k=>{
   const x=document.getElementById(k);return [x.clientWidth,x.clientHeight]
  }));
  assert.equal(await p.evaluate(()=>!!window.SkyAndroid),false);
  await close();return cold
 }
 const rects=[await checkFrame(p,393,715)];
 await play(p);
 rects.push(await turn(p,854,393),await turn(p,393,715));
 assert.equal(await p.evaluate(()=>!!window.SkyAndroid||!!document.getElementById('s21androidFull')||!!lab.requests.length),false);
 await close();return rects
}
module.exports={load,file,play,checkFrame,tap,shot};
if(require.main===module)(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  for(const name of (process.env.SKY_CASES||'legacy,native,portrait,androidApp,embedded,denied,throw,apple,appleLateApp,appleColdApp').split(',')){
   if(name==='legacy')await legacy(browser);
   else if(name.startsWith('apple')){
    const now=await appleCheck(browser,name,file);
    if(before)assert.deepEqual(now,await appleCheck(browser,name,before));
    if(name.endsWith('App')&&now.some(d=>d[0]===0))console.warn(name,'iOS spoof has no layout in Chromium',before?'on both builds':'','— use real Safari for this check');
    else console.log(name,'non-Android controls OK',before?'identical bounding boxes':'')
   }else if(['native','portrait','androidApp'].includes(name))await fullscreen(browser,name);
   else await fallback(browser,name)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
