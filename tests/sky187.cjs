// Run with node tests/sky187.cjs campaign.html or mobile-offline/index.html.
// Load the actual textures and run the production renderer without network or persistent storage.
const fs=require('node:fs'),chapter=fs.readFileSync(__dirname+'/chapter150.cjs','utf8');
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')")).replace('ctx.window=ctx',`
 els['#s21canvas']=Object.assign(canvas,{style:{},focus:noop,addEventListener:noop});
 els['#s21air']=Object.assign(createCanvas(842,389),{style:{},hidden:true});
 ctx.reduce={matches:false,addEventListener:noop};
 ctx.saveFrame=process.env.SKY_TEST_IMAGE;ctx.window=ctx
`).replace('ctx.matchMedia=()=>({matches:true,addEventListener:noop})',"ctx.matchMedia=q=>q.includes('reduced-motion')?ctx.reduce:({matches:true,addEventListener:noop})");
const checks=String.raw`
(async()=>{
 sound=musicOn=cloudEnabled=false;
 const stage=document.getElementById('battleStage');
 const size=(w,h)=>{
  const mw=Math.min(w,h*W/H),mh=mw*H/W;
  stage.skyView={w,h,mw,mh,sx:(w-mw)/2,sy:(h-mh)/2,ratio:h/w};
  stage.skyPads=[{el:$('joy'),x:70,y:310,r:95},{el:$('fire'),x:862,y:327,r:73}]
 };
 size(852,342);level=1;state='play';reset();worldArt.begin();bplus.preload();
 for(let i=0;i<35&&!bplus.active;i++){await delay();draw()}
 assert(bplus.active && !$('air').hidden);assert.equal(stage.dataset.scene,'bplus');
 const image=()=>{
  const frame=endSurface(1220,490),b=frame.getContext('2d');
  b.drawImage($('horizon'),0,0,1220,490);bplus.lens.capture(b,1220,490);
  return frame.toBuffer('image/png')
 };
 const snap=()=>JSON.stringify([p.x,p.y,p.hp,shots.map(o=>[o.x,o.y]),walls.map(o=>[o.k,o.x,o.y,o.hp]),base.x,base.y]);
 for(let n=1;n<=10;n++){
  level=n;state='play';coopMode=n%2===0;reset();spawn(144);spawn(792);time=.2;
  const initial=snap();draw();assert.equal(snap(),initial);assert(bplus.active);
  if(n===1&&saveFrame)fs.writeFileSync(saveFrame,image());
  const first=c.style.transform;assert(first.startsWith('matrix3d('));assert(!first.includes('NaN'));
  time+=.12;p.x=185;p.y=110;p.alt=1;p.dash=3.68;draw();assert.notEqual(c.style.transform,first);
  const hit=walls.find(w=>w.k==='b');if(hit){hit.hp=1;draw();walls.splice(walls.indexOf(hit),1);draw()}
  const s={shot:[p.x,p.y,0,2,0],won:true};freezeBattle(s,820,375);
  assert(s.projected.scale>0&&s.projected.x>0&&s.projected.y>0);
  p.alt=0;p.dash=0;time+=.12;draw()
 }
 for(const [w,h] of [[667,320],[852,342],[932,358],[640,440],[1434,478]]){
  size(w,h);draw();
  for(const sign of [-1,1]){
   p.x=sign>0?W:0;p.y=sign>0?H:0;joy=[sign,sign];
   for(let k=0;k<20;k++){time+=.05;bplus.update()}
   for(const x of [0,W])for(const y of [0,H]){
    const pos=bplus.lens.project(x,y,w,h);
    assert(pos.x>=-.01&&pos.x<=w+.01&&pos.y>=-.01&&pos.y<=h+.01,'out of view '+JSON.stringify(pos));
   }
   const m=c.style.transform.slice(9,-1).split(',').map(Number);assert.equal(m.length,16);
   const view=stage.skyView,scale=view.mw/W;
   for(const [i,pad] of stage.skyPads.entries()){
    const a=bplus.lens.project(pad.x,pad.y,w,h);
    assert(Math.abs(a.x-(view.sx+[70,862][i]*scale))<.01);
    assert(Math.abs(a.y-(view.sy+[310,327][i]*scale))<.01);
    const dx=(pad.x-W/2)*scale,dy=(pad.y-H/2)*scale,z=m[7]*dy+m[15];
    assert(Math.abs(w/2+(m[0]*dx+m[4]*dy+m[12])/z-a.x)<.01);
    assert(Math.abs(h/2+(m[5]*dy+m[13])/z-a.y)<.01);
   }
  }
 }
 reduce.matches=true;time++;draw();const stable=c.style.transform;
 time++;p.alt=1;draw();assert.equal(c.style.transform,stable);
 level=11;reset();draw();assert(!bplus.active&&$('air').hidden);assert.equal(c.style.transform,'');assert.equal(stage.skyPads[0].x,70);
 level=1;reset();worldArt.begin();for(let i=0;i<30&&!bplus.active;i++){await delay();draw()}
 assert(bplus.active);state='ready';draw();assert(!bplus.active);assert.equal(stage.skyPads[1].y,327);
 console.log('B+ OK: ten stages, damage, victory projection, flight, dash, five layouts, inverse pad projection, reduced motion, world transitions');
})().catch(e=>{console.error(e);throw e});
`;
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
