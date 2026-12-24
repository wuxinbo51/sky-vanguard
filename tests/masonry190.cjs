// Exercise the full map list on a phone profile. Injection is confined to local test pages.
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const {file,load,shot,tap}=require('./android189.cjs');
const variant=file.includes('mobile-offline')?'home':'web';
function hooks(){
 sound=musicOn=cloudEnabled=false;
 const ready=()=>worldArt.active&&(level<=10?bplus.active&&skyProps.active:bplus.masonry);
 function startAt(n){
  level=n;state='play';link=null;coopMode=n%2===0;reset();clearTouch();draw()
 }
 function wait(){draw();return ready()}
 function scan(){
  const {current,layer}=worldArt.inspect();
  const b=layer.getContext('2d'),k=layer.width/W;
  const img=b.getImageData(0,0,layer.width,layer.height).data;
  const lost=[],kinds={b:0,m:0,s:0,blast:0};
  for(const w of walls){
   const offset=4*(Math.floor(k*(w.x+18))+layer.width*Math.floor(k*(w.y+18)));
   if(!(img[offset+3]>=148))lost.push([w.x,w.y,w.k]);
   kinds[w.explosive?'blast':w.k]++;
  }
  const copy=document.createElement('canvas');copy.width=78;copy.height=36;
  const ctx=copy.getContext('2d');ctx.drawImage($('horizon'),0,0,78,36);
  const sky=ctx.getImageData(0,0,78,36).data;
  let holes=0,bright=0;
  for(let j=0;j<sky.length;j+=4){if(sky[j+3]<245)holes++;if(Math.max(sky[j],sky[j+1],sky[j+2])>=110)bright++}
  const before=JSON.stringify([walls,p.hp,p.energy,base.hp,kills,time]);
  draw();const same=before===JSON.stringify([walls,p.hp,p.energy,base.hp,kills,time]);
  return {current,level,same,kinds,lost,holes,bright,city:bplus.active,shared:bplus.masonry,proj:c.style.transform,active:!!jade.run}
 }
 // Draw the same fixture in both chapters without the separate sky tint, then compare every pixel.
 let reference;
 function tiles(reset=false){
  const prev=walls;const buf=document.createElement('canvas');buf.width=936;buf.height=432;
  const b=buf.getContext('2d');
  try{
   walls=[['b',1],['b',3],['b',4],['m',6],['m',8],['m',9],['m',11],['m',12],['m',13],['s',16],['s',19]].map(([k,x])=>({x:x*36,y:252,k,hp:2}));
   const paint=()=>{b.clearRect(0,0,936,432);bplus.terrain(b,()=>{throw Error('unexpected legacy texture')});return b.getImageData(0,210,810,126).data};
   const intact=paint();walls[0].hp--;const cracked=paint();walls.splice(1,1);const broken=paint();
   if(!cracked.some((v,i)=>v!==intact[i])||!broken.some((v,i)=>v!==cracked[i])||b.getImageData(126,270,1,1).data[3]>100)throw Error('damage or gap missing');
   const states=[intact,cracked,broken];
   if(!reference||reset)reference=states;
   const delta=Array.from({length:3},()=>({max:0,changed:0,sum:0,count:0}));
   for(let s=0;s<3;s++){
    const a=states[s],b=reference[s];
    for(let i=0;i<a.length;i+=4){
     if(!a[i+3]&&!b[i+3])continue;
     const x=i/4%810,t=delta[x<192?0:x<540?1:2];
     for(let j=0;j<4;j++){
      const diff=j===3?Math.abs(a[i+j]-b[i+j]):Math.abs(a[i+j]*a[i+3]-b[i+j]*b[i+3])/255;
      t.count++;if(diff)t.changed++;t.sum+=diff;t.max=Math.max(t.max,diff)
     }
    }
   }
   return delta.map(t=>[t.changed,+t.max.toFixed(2),+(t.sum/t.count).toFixed(4)])
  }finally{walls=prev}
 }
 return {startAt,scan,wait,tiles}
}
const fixture={
 init:()=>{
  localStorage.setItem('sky-vanguard.campaign.v1',JSON.stringify({selected:11,unlocked:11,cleared:{10:{score:1980}}}));
  const drawImage=CanvasRenderingContext2D.prototype.drawImage,layers=new Set();
  window.blank=1;window.skipped=0;
  CanvasRenderingContext2D.prototype.drawImage=function(im,...args){
   if(im instanceof HTMLImageElement&&/\/(tiles190|props188)\.webp$/.test(im.src)){
    layers.add(this.canvas);
    if(window.blank){window.skipped++;return}
   }
   if(typeof ImageBitmap!=='undefined'&&im instanceof ImageBitmap)layers.add(this.canvas);
   return drawImage.call(this,im,...args)
  };
  window.lose=()=>{
   window.blank=0;
   for(const layer of layers)layer.getContext('2d').clearRect(0,0,layer.width,layer.height);
   dispatchEvent(new Event('pageshow'))
  }
 },
 html:fs.readFileSync(file,'utf8')
  .replace('return {preview,begin,detail,light:glow,','return {inspect:()=>({current,layer}),preview,begin,detail,light:glow,')
  .replace('function loop(t){',()=> 'window.artQA=('+hooks.toString()+')();function loop(t){if(state==="play")return;')
  .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();')
};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--disable-extensions','--disable-accelerated-2d-canvas','--disable-background-networking']});
 try{
  const {p,close}=await load(browser,variant==='web'?'appleApp':'portrait',file,fixture);
  try{
   await p.waitForFunction(()=>window.artQA);
   await tap(p,'s21soloMode');await p.setViewportSize({width:860,height:393});
   const check=async n=>{
    await p.waitForFunction(()=>artQA.wait(),null,{timeout:7000});
    const s=await p.evaluate(()=>artQA.scan());
    assert.equal(s.level,n);
    assert(s.same&&!s.holes&&s.bright>6&&!s.lost.length,JSON.stringify(s));
    assert.equal(s.active,n>=11&&n<=20);
    assert.equal(s.current,n<=10?'city':n<=20?'jade':'w'+Math.ceil(n/10));
    assert.equal(s.shared,n>10);assert.equal(s.city,n<=10);
    if(n>10)assert(!s.proj);
    return s.kinds
   };
   const loadStage=async n=>{await p.evaluate(n=>artQA.startAt(n),n);return check(n)};
   await check(11);assert(await p.evaluate(()=>window.skipped>0));
   const before=await p.evaluate(()=>artQA.tiles());await p.evaluate(()=>lose());await check(11);
   // Some Chromium builds give ImageBitmap and HTMLImageElement different filtering at the metal trim.
   const recovered=await p.evaluate(()=>artQA.tiles());
   assert.deepEqual(recovered.slice(0,2),before.slice(0,2));
   assert(recovered[2][1]<32&&recovered[2][2]<2,JSON.stringify(recovered));
   console.log('Bitmap vs native steel, max & mean channel difference',recovered[2].slice(1));
   const normal=await p.evaluate(()=>artQA.tiles(true));
   const total={b:0,s:0,m:0,blast:0};
   for(let n=11;n<=100;n++){
    const count=await loadStage(n);
    for(const k in total)total[k]+=count[k];
    if(n%10===1||[14,18,20,100].includes(n))await shot(p,variant+'-world-'+n);
   }
   await loadStage(2);assert.deepEqual(await p.evaluate(()=>artQA.tiles()),normal);
   await loadStage(11);await check(11);
   assert.deepEqual(await p.evaluate(()=>artQA.tiles()),normal);
   console.log('PASSED',file,'90 stages',JSON.stringify(total),'cold load, bitmap recovery, restore, identical textures, cracks, gaps and transitions');
  }finally{await close()}
 }finally{await browser.close()}
})().catch(err=>{console.error(err.stack.slice(0,650));process.exitCode=1});
