// node tests/sky240.cjs [campaign.html | mobile-offline/index.html] [path to previous HTML]
// Offline VM. Per scenario: old save, new load and replay, new save, reload.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
// Chromium normally maps these families to a CJK fallback. Native canvas
// needs an explicit alias or the Chinese labels render as empty boxes.
const cjk='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc';
if(fs.existsSync(cjk))for(const face of ['system-ui','Microsoft YaHei'])GlobalFonts.registerFromPath(cjk,face);
const file=path.resolve(process.argv[2]||path.join(__dirname,'../campaign.html'));
const assets=path.dirname(file);
const candidate=fs.readFileSync(file,'utf8');
// In a shallow checkout a version-tag fixture exercises persistence. Pass the
// archived entry to seed from the previous implementation before a release.
const baseline=process.argv[3]?fs.readFileSync(process.argv[3],'utf8'):candidate.replace(/TRACE_VERSION='[.0-9]+'/, "TRACE_VERSION='0.23.3'");
async function bootCheck(fail,phase,store){
const src=(phase==='seed'?baseline:candidate).split('<script>').find(s=>s.includes("const root=document.getElementById('sky21')")).split('</script>')[0];
const boot=src.indexOf('reset();cloudInit()');
assert(boot>0);
const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const replayCanvas=createCanvas(936,432);
let replayURL='';
const canvas=createCanvas(1404,648),horizon=createCanvas(1404,648);
let noop=()=>{},els={},el=id=>els[id]??=new Proxy({style:{setProperty:noop,removeProperty:noop},dataset:{},getContext:()=>canvas.getContext('2d'),classList:{add:noop,toggle:noop,contains:()=>false,remove:noop},querySelector:el,querySelectorAll:()=>[],getBoundingClientRect:()=>({width:936,height:432,x:0,y:0}),hidden:true,value:'',innerHTML:''},{get:(a,k)=>a[k]??noop});
const air=createCanvas(1404,648);
els['#s21air']=Object.assign(air,{style:{},dataset:{},hidden:true});
els['#s21horizon']=horizon;
els['#s21traceCanvas']=replayCanvas;
let menuCSS='';
el('#s21overlay').style.setProperty=(key,v)=>{if(key==='--sector-bg')menuCSS=v};
els['#s21canvas']=Object.assign(canvas,{style:{setProperty:noop,removeProperty:noop},dataset:{},addEventListener:noop,focus:noop});
el('battleStage').skyView={w:936,h:432,mw:936,mh:432,sx:0,sy:0,ratio:432/936};
el('battleStage').skyPads=[];
let loads=[],missing=[],faults=[];
class LocalImage extends Image{
  set src(s) {
    this.url=s;const rel=s.split(/[?#]/)[0],abs=path.resolve(assets,rel);
    if(fail && /sky24.*webp/i.test(rel)){faults.push(rel);setTimeout(()=>this.onerror?.(Error('simulated image loss')),rel.includes('bg-47')?9:1);return}
    if(!fs.existsSync(abs)){missing.push(s);throw Error('missing '+s)}
    loads.push(s);super.src=fs.readFileSync(abs)
  }
  get src(){return this.url||''}
}
let ctx={previous:baseline.match(/TRACE_VERSION='([.0-9]+)'/)[1],fail,phase,probe,replayURL:()=>replayURL,menuCSS:()=>menuCSS,assert,Image:LocalImage,delay:(ms=50)=>new Promise(r=>setTimeout(r,ms)),console,URL,URLSearchParams,location:new URL('https://sky.test/'),performance,navigator:{},localStorage:storage,document:{body:el('body'),documentElement:el('html'),createElement:name=>name==='canvas'?createCanvas(1,1):el(name),querySelector:el,getElementById:el,addEventListener:noop,querySelectorAll:()=>[]},setTimeout:noop,setInterval:noop,addEventListener:noop,requestAnimationFrame:noop,clearTimeout:noop,clearInterval:noop,innerWidth:936,innerHeight:432,matchMedia:q=>({matches:q.includes('pointer:coarse'),addEventListener:noop})};
ctx.window=ctx;
// Track where decoded source pixels are painted, even through cached canvases.
const refs=new WeakMap(),direct=new WeakMap(),proto=Object.getPrototypeOf(canvas.getContext('2d'));
const drawImage=proto.drawImage,clearRect=proto.clearRect;
const sources=v=>v instanceof LocalImage?[v.src.split('/').at(-1)]:Array.from(refs.get(v)||[]);
proto.drawImage=function(im,...args){
 const names=sources(im),dest=this.canvas;
 if(dest===replayCanvas && im instanceof LocalImage && args.at(-2)===936 && args.at(-1)===432)replayURL=im.src;
 if(dest===horizon && names.length && (args.at(-2)>=dest.width && args.at(-1)>=dest.height))refs.delete(dest);
 if(im instanceof LocalImage&&im.src.includes('/sky24/')){
   if(!direct.has(dest))direct.set(dest,[]);
   direct.get(dest).push({name:names[0],rect:args});
 }
 if(!refs.has(dest)) refs.set(dest,new Set());
 for(const name of names)refs.get(dest).add(name);
 return drawImage.call(this,im,...args);
};
proto.clearRect=function(x,y,w,h){
 if(x===0&&y===0&&w>=936&&h>=432){refs.delete(this.canvas);direct.delete(this.canvas)}
 return clearRect.call(this,x,y,w,h);
};
function probe(layer) {
 const a=horizon.getContext('2d').getImageData(702,324,1,1).data;
 assert(a[3]>250 && a[0]+a[1]+a[2]>12,'empty horizon');
 return {sky:sources(horizon),walls:sources(layer),front:sources(canvas),
   tiles:(direct.get(layer)||[]).filter(d=>d.name==='tiles.webp').map(d=>d.rect),
   subjects:direct.get(canvas)||[]};
}
async function test(){
 sound=musicOn=cloudEnabled=false;
 let seed=12345;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const samples=Array.from({length:100},(_,i)=>i+1).concat([47,66,29,35,27,2,12,100,47]);
 const scene=n=>n<21?0:n<31?27:n<34?31:n<38?35:n<41?40:n<51?47:n<61?60:n<71?66:n<81?76:n<91?88:100;
 const legacy=n=>n<11?'city-sky':n<21?'jade-ravine190':n<31?'fjord220':n<34?'foundry230':n<38?'mill231':n<41?'shrine231':'w'+Math.ceil(n/10)+'-sky';
 const expected=n=>n<21?legacy(n):'sky24/bg-'+scene(n);
 const checkMenu=(n,settled=false)=>{
   const css=menuCSS();
   assert(css.includes('art-v112/'+(settled&&fail?legacy(n):expected(n))+'.webp'),n+' menu mismatch '+css);
 };

 function runReplaySample(n){
   level=n;coopMode=n%2===0;state='play';reset();clearTouch();traceBegin();
   for(let i=0;i<40;i++){
      joy=i<25?[.25,-.55]:[0,0];fire=i>=15;
      step(1/60,false);traceCapture();
   }
   traceFinish('abandoned','local VM test');recording=null;state='ready';
 }
 if(window.phase==='seed'){
   progress.unlocked=100;progress.selected=47;
   progress.cleared[47]=true;progress.coopCleared[27]=true;
   progress.medals[35]=['决战测试'];progress.failed[66]=2;
   saveProgress();
   for(const n of [1,16,27,31,35,40,47,60,66,76,88,100])runReplaySample(n);
   assert.equal(traceHistory.length,12);assert.equal(traceHistory[0].version,previous);
   return;
 }
 const verifyReload=window.phase==='reload';
 assert.equal(level,verifyReload?88:47);
 assert.equal(progress.unlocked,100);assert(progress.cleared[47]&&progress.coopCleared[27]);
 assert.equal(progress.medals[35][0],'决战测试');assert.equal(progress.failed[66],2);
 assert.equal(traceHistory.length,verifyReload?14:12);
 assert.equal(traceHistory.filter(r=>r.version===previous).length,12);
 assert.equal(traceHistory.filter(r=>r.version===TRACE_VERSION).length,verifyReload?2:0);
 const saved=localStorage.getItem(CAMPAIGN_KEY),savedHistory=localStorage.getItem(TRACE_KEY);
 reset();traceOpen();
 for(const r of traceHistory){
    const n=r.summary.level;
    assert(r.frames.length>=4&&r.result==='abandoned','invalid sample '+n);
    traceSelect(r.id);assert.equal(traceView.id,r.id);
    const expectedPath='art-v112/'+(fail?legacy(n):expected(n))+'.webp';
    for(let i=0;i<100&&!(replaySky?.naturalWidth>0&&window.replayURL().endsWith(expectedPath));i++)await delay(10);
    assert(replaySky?.naturalWidth>0&&replaySky.src.endsWith(expectedPath),'replay load '+n+' '+replaySky?.src);
    assert(window.replayURL().endsWith(expectedPath),'replay paint '+n+' '+window.replayURL());
    tracePlaying=true;traceClock=0;traceLast=0;traceTick(5000);
    assert.equal(traceIndex,r.frames.length-1);assert.equal(tracePlaying,false);
 }
 traceSelect(traceHistory.find(r=>r.summary.level===47).id);
 traceSelect(traceHistory.find(r=>r.summary.level===35).id);
 await delay(95);
 assert(window.replayURL().endsWith('art-v112/'+(fail?legacy(35):expected(35))+'.webp'),'stale replay background '+window.replayURL());
 traceClose();
 assert.equal(localStorage.getItem(CAMPAIGN_KEY),saved);assert.equal(localStorage.getItem(TRACE_KEY),savedHistory);
 if(verifyReload){console.log('new save readback passed, verified 12 previous and 2 new replays');return}
 const heroLevels=[35,40,60,100];
 // The new escort and foreground lenses are drawn with paths, not
 // additional copies of the sites and boss sheets. Verify their real
 // locations and that each paint hook adds filled geometry.
 const sea=typeof tide!=='undefined'&&!!tide.submarine;
 const cityLights=typeof neon!=='undefined'&&!!neon.art;
 const summit=typeof zenith!=='undefined'&&!!zenith.art;
 const painted={};
 const custom=sea?[[tide,'submarine'],[tide.art,'wings'],[tide.art,'heart']]:[];
 if(cityLights)custom.push([neon.art,'wings'],[neon.art,'heart']);
 if(summit)custom.push([zenith.art,'wings'],[zenith.art,'heart']);
 for(const [owner,key] of custom){
  const paint=owner[key];
  owner[key]=function(ctx,o){
   if(key==='submarine')assert(targets().includes(o));
   else if(key==='heart')assert(foes.includes(o)&&o.ace&&o.r===(summit&&owner===zenith.art?22:21));
   // Six clipped wing sprites and the armored hull replace path fills
   // on the final guardian. Its sealed heart also uses the atlas.
   const sovereign=summit&&owner===zenith.art&&level===100&&sky24.hero();
   const fill=ctx.fill,sprite=ctx.drawImage;let drawn=0,sprites=0;
   if(sovereign)ctx.drawImage=function(...args){sprites++;return sprite.apply(this,args)};
   ctx.fill=function(...args){drawn++;return fill.apply(this,args)};
   try{return paint.apply(this,arguments)}
   finally{
    ctx.fill=fill;
    if(sovereign){
     ctx.drawImage=sprite;
     assert.equal(sprites,key==='wings'?7:1,'sovereign '+key+' sprite count');
     if(key==='heart')assert(drawn>=1,'core outline missing')
    }else assert(drawn>=2,key+' has no geometry at '+level);
    painted[key]=level
   }
  }
 }

 progress.unlocked=100;
 for(let n=1;n<=100;n++)progress.cleared[n]=true;
 let lastWorld=-1,menus=0,total=0,tileTotal=0,siteTotal=0,bossTotal=0;
 for(const n of samples){
   if(lastWorld!==worldOf(n)||n===34||n===38){
      if(state==='play')exitBattle();
      level=n;campaignMenu();showHangar('maps');
      assert.equal(state,'ready');assert.equal($('overlay').dataset.home,'maps');checkMenu(n);
      const page=(worldOf(n)+1)%10;
      renderLevels(page);checkMenu(10*page+1);
      renderLevels(worldOf(n));checkMenu(n);await delay(15);checkMenu(n,true);
      assert.equal($('pick').disabled,false,'missing menu selection '+n);
      $('pick').onclick();assert.equal(level,n,'wrong selected level '+n);
      assert.equal($('overlay').dataset.home,'flight','menu did not close '+n);
      menus++;lastWorld=worldOf(n);
   }
   clearDebrief();level=n;state='play';coopMode=true;link=null;reset();clearTouch();
   $('overlay').style.display='none';modeUI();
   worldArt.begin();if(polar.active)polar.warm();if(lava.active)lava.warm();bplus.update();
   const ready=()=>worldArt.active&&(n<=10?bplus.active:bplus.masonry)&&(!polar.active||polar.ready)&&(!lava.active||lava.ready)&&(n<11||n>20||jadeArt.ready)&&(fail||n<21||sky24.tiled)&&(!heroLevels.includes(n)||fail||sky24.hero());
   for(let i=0;i<100&&!ready();i++){await delay(22);worldArt.begin();bplus.update()}
   assert(ready(),'art unresolved '+n);
   draw();for(let i=0;i<3;i++)step(1/60,false);draw();
   const snap=window.probe(window.lastLayer);
   const updated=n>=21&&!fail;
   const sky=n<=10?'cloudsea190.webp':(updated?'bg-'+scene(n):legacy(n))+'.webp';
   assert(snap.sky.includes(sky),n+' unexpected sky '+snap.sky+' expected '+sky);
   assert.equal(state,'play');assert(p.hp>0&&targets().length>0,'no player/base '+n);
   assert(snap.front.includes('squadron.webp'),'no aircraft '+n);
   assert.equal(sky24.tiled,updated,'wall atlas readiness '+n);
   assert.equal(sky24.orbital,n>=81&&n<=90&&!fail,'orbital readiness '+n);
   assert.equal(sky24.hero(),updated&&heroLevels.includes(n),'hero readiness '+n);
   assert.equal(snap.front.includes('boss.webp'),false,'boss visible before spawning '+n);
   if(sea&&n===59)assert.equal(painted.submarine,59,'no moving submarine');
   if(updated){
     const plain=walls.filter(w=>!w.explosive);
     assert.equal(snap.tiles.length,plain.length,'painted wall count '+n);
     for(const [i,w] of plain.entries()){
      const tile=snap.tiles[i],index=w.k==='m'?8:w.k==='s'?9:Math.ceil(n/10)-3;
      assert(tile[0]===3+96*(index%4)&&tile[1]===3+96*Math.floor(index/4),'wall texture '+n+' '+i+' '+tile);
      assert(tile[4]+tile[6]/2===w.x+18&&tile[5]+tile[7]/2===w.y+(index===0?16:18),'wall placement '+n);
     }
     tileTotal+=plain.length;
     const sites=snap.subjects.filter(d=>d.name==='sites.webp'&&d.rect[1]===3);
     if(sea&&n===59){assert.equal(sites.length,0,'castle should not overlay submarine')}else if(n!==33&&n!==38){
       assert.equal(sites.length,targets().length,'site count '+n);
       assert(sites.every(d=>d.rect[0]===(n===27?3:n===47?419:211)),'wrong site art '+n);
       siteTotal+=sites.length;
     }else{
       assert.equal(sites.length,0,'unexpected site override '+n);
       assert(snap.front.includes('caldera230.webp'),'special site missing '+n);
     }
     if(n>=81&&n<=90)assert(snap.subjects.some(d=>d.name==='props.webp'&&d.rect[0]===175&&d.rect[1]===347),'orbital art '+n);
   }else{
     assert.equal(snap.tiles.length+snap.subjects.length,0,'unexpected sky24 sprites '+n);
     if(walls.some(w=>!w.explosive)){
       const family=n>20&&n<=30?'polar220.webp':n>30&&n<=40?'caldera230.webp':'tiles190.webp';
       assert(snap.walls.includes(family)||snap.walls.includes('props188.webp'),n+' missing wall art '+snap.walls);
     }
   }
   if(heroLevels.includes(n)||summit&&n===95||sea&&n===55||cityLights&&(n===65||n===70)){
     reset();clearTouch();kills=spawned=N-1;missionObjects.forEach(o=>o.done=true);assert(spawn(468));
     for(let i=0;i<105;i++)step(1/60,false);
     assert(foes.some(e=>e.ace),'no boss '+n);
     draw();
     const after=window.probe(window.lastLayer),id=heroLevels.indexOf(n);
     const heroes=after.subjects.filter(d=>d.name==='boss.webp');
     if(summit&&(n===95||n===100)){
        assert.equal(painted.wings,n,'no wings '+n);assert.equal(painted.heart,n,'no reactor '+n);
        if(updated&&n===100)assert(heroes.length===8&&heroes.every(d=>d.rect[0]===423&&d.rect[1]===423),'wrong sovereign art');
        else assert(!heroes.length,'unexpected atlas '+n)
     }else if(sea&&(n===55||n===60)||cityLights&&(n===65||n===70)){
        assert.equal(painted.wings,n,'no boss at '+n);assert.equal(painted.heart,n,'no core at '+n);
        if(n===60&&updated)assert(heroes.length>=1&&heroes.every(d=>d.rect[0]===3&&d.rect[1]===423),'incorrect manta sprite');
        else assert(!heroes.length,'unexpected sprite for custom boss '+n)
     }else if(updated){
        assert(heroes.length>=2&&heroes.every(d=>d.rect[0]===3+420*(id%2)&&d.rect[1]===3+420*Math.floor(id/2)),n+' incorrect boss artwork');
     }else{
        assert(!heroes.length&&after.front.includes(n<=40?'caldera230.webp':'crowns.webp'),n+' missing legacy boss '+after.front);
     }
     bossTotal++;
   }
   total++;
 }
 // Switch worlds without waiting for any image loads. A stale async result
 // must never replace the final world or its wall atlas.
 state='ready';level=47;campaignMenu();showHangar('maps');
 renderLevels(4);checkMenu(47);renderLevels(6);checkMenu(61);await delay(18);checkMenu(61,true);
 renderLevels(4);renderLevels(0);await delay(18);checkMenu(1,true);
 const rapid=[31,27,88,21,40,90,100,35,47];
 for(const n of rapid){
    level=n;state='play';reset();clearTouch();worldArt.begin();bplus.update();draw();
 }
 for(let i=0;i<100&&!worldArt.active;i++){await delay(22);worldArt.begin();bplus.update()}
 await delay(120);draw();
 const final=window.probe(window.lastLayer);
 assert.equal(state,'play');assert.equal(level,47);
 assert(final.sky.includes(fail?'w5-sky.webp':'bg-47.webp'),'late async sky '+final.sky);
 assert(final.walls.includes(fail?'tiles190.webp':'tiles.webp'),'late async wall '+final.walls);
 assert(final.front.includes(fail?'fortress.webp':'sites.webp'),'late async site '+final.front);
 for(const n of [47,88])runReplaySample(n);
 progress.selected=88;saveProgress();assert.equal(JSON.parse(localStorage.getItem(CAMPAIGN_KEY)).selected,88);
 assert.equal(JSON.parse(localStorage.getItem(TRACE_KEY)).length,14);
 console.log({rapid:rapid.length,mode:fail?'sky24 unavailable':'new art',menus,total,tileTotal,siteTotal,bossTotal});
}
try{
 const input=src.slice(0,boot).replace('g.drawImage(layer,0,0,W,H);','window.lastLayer=layer;g.drawImage(layer,0,0,W,H);');
 await vm.runInNewContext(input+'return ('+test.toString()+')()})();',ctx);
 assert.deepEqual(missing,[],'unavailable assets');
 if(fail&&phase!=='seed')assert(faults.length,'no injected failures');
}finally{proto.drawImage=drawImage;proto.clearRect=clearRect}
}
async function main(){
 for(const fail of [false,true]){
    const store=new Map();
    for(const phase of ['seed','main','reload'])await bootCheck(fail,phase,store);
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
