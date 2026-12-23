// Run with node tests/sky187.cjs campaign.html or mobile-offline/index.html.
// Load the actual textures and run the production renderer without network or persistent storage.
const fs=require('node:fs'),chapter=fs.readFileSync(__dirname+'/chapter150.cjs','utf8');
const footer=chapter.slice(chapter.indexOf("const fs=require('fs')")).replace('ctx.window=ctx',`
 els['#s21canvas']=Object.assign(canvas,{style:{},focus:noop,addEventListener:noop});
 els['#s21air']=Object.assign(createCanvas(842,389),{style:{},hidden:true});
 ctx.reduce={matches:false,addEventListener:noop};
 ctx.saveFrame=process.env.SKY_TEST_IMAGE;ctx.noAtlas=!!process.env.SKY_NO_PROPS;ctx.window=ctx
`).replace('ctx.matchMedia=()=>({matches:true,addEventListener:noop})',"ctx.matchMedia=q=>q.includes('reduced-motion')?ctx.reduce:({matches:true,addEventListener:noop})");
const checks=String.raw`
(async()=>{
 sound=musicOn=cloudEnabled=false;
 const NativeImage=Image;let requests=0;
 Image=class extends NativeImage{
  set src(file){
   if(file.endsWith('/props188.webp')){
    requests++;
    if(noAtlas)throw Error('Simulated atlas request failure')
   }
   super.src=file
  }
 };
 const stage=document.getElementById('battleStage');
 const size=(w,h)=>{
  const mw=Math.min(w,h*W/H),mh=mw*H/W;
  stage.skyView={w,h,mw,mh,sx:(w-mw)/2,sy:(h-mh)/2,ratio:h/w};
  stage.skyPads=[{el:$('joy'),x:70,y:310,r:95},{el:$('fire'),x:862,y:327,r:73}]
 };
 size(852,342);level=1;state='play';reset();worldArt.begin();bplus.preload();
 for(let i=0;i<35&&!bplus.active;i++){await delay();draw()}
 assert(bplus.active && !$('air').hidden);assert.equal(stage.dataset.scene,'bplus');
 for(let i=0;i<25&&!noAtlas&&!skyProps.active;i++){await delay();draw()}
 assert.equal(skyProps.active,!noAtlas);
 assert.equal(requests,1);
 const image=()=>{
  const frame=endSurface(1220,490),b=frame.getContext('2d');
  b.drawImage($('horizon'),0,0,1220,490);bplus.lens.capture(b,1220,490);
  return frame.toBuffer('image/png')
 };
 const snap=()=>JSON.stringify([p.x,p.y,p.hp,shots.map(o=>[o.x,o.y]),walls.map(o=>[o.k,o.x,o.y,o.hp]),base.x,base.y]);
 // Exercise the complete range of timed rewards, special targets and charge states.
 // Keep the original fallback under test even if just this atlas fails to load.
 const propState=()=>JSON.stringify([snap(),loot,city.drop,city.op,powerItems,missionObjects,cargo,turrets]);
 const verify=()=>{const before=propState();draw();assert.equal(propState(),before)};
 if(!noAtlas){
  const pixels=new Set();
  const tile=endSurface(64,64),brush=tile.getContext('2d');
  for(const key of [...skyProps.prizes,'freeze','rapid','heal','energy','supply','gold','gun','core','blast','up','gate']){
    brush.clearRect(0,0,64,64);skyProps.icon(key,32,32,64,brush);
    const data=brush.getImageData(0,0,64,64).data;
    let ink=0;
    for(let i=3;i<data.length;i+=4)if(data[i]>128)ink++;
    assert(ink>760&&ink<3550,key+' opaque pixels '+ink);
    pixels.add(tile.toBuffer('image/png').toString('base64'))
  }
  assert.equal(pixels.size,16)
 }
 for(const n of [1,7,9]){
  level=n;state='play';reset();time=3.2;kills=n===7?48:0;
  loot=[{x:332,y:164,value:1},{x:420,y:155,value:3}];
  turrets=[{x:602,y:312,life:17,dir:-1.05}];
  for(let i=0;i<6;i++){
   city.op={kind:i,x:675,y:301,hp:3,end:12,hold:0};
   city.drop={type:i%5,x:480,y:204,end:i===1?5:11};
   powerItems=[{x:653,y:192,type:POWER_TYPES[i%3].id,life:i%2?1:7}];
   verify()
  }
  if(n===7){
   if(!noAtlas)for(const o of missionObjects){
    assert(!plateAreas.some(a=>Math.abs(a.y-o.y)<29&&a.x<o.x+16&&a.right>o.x-16),'plate covers cargo '+o.i)
   }
   cargo=missionObjects[3];cargo.pickupAt=time;verify();
   // A second frame uses the cached terrain, including the explosive blocks.
   const bomb=walls.find(w=>w.explosive);
   assert(bomb);
   if(!noAtlas){
    const z=c.width/W;
    const red=()=>g.getImageData((bomb.x+4)*z,(bomb.y+4)*z,Math.floor(28*z),Math.floor(28*z)).data
     .filter((v,i,a)=>i%4===0&&v>140&&v>a[i+1]*1.38).length;
    verify();assert(red()>15,'missing explosive on cached terrain')
   }
  }
 }
 assert.equal(requests,1);
 console.log(noAtlas?'B+ missing atlas fallback OK':'B+ props: 16 distinct sprites, cargo, countdowns, sorties and state integrity OK');
 for(let n=1;n<=10;n++){
  level=n;state='play';coopMode=n%2===0;reset();spawn(144);spawn(792);time=.2;
  const initial=snap();draw();assert.equal(snap(),initial);assert(bplus.active);
  if(n===1&&saveFrame)fs.writeFileSync(saveFrame,image());
  const first=c.style.transform;assert(first.startsWith('matrix3d('));assert(!first.includes('NaN'));
  const layer=id=>$(id).toBuffer('image/png');
  const far=n===1&&layer('horizon'),near=n===1&&layer('air');
  time+=.12;p.x=185;p.y=110;p.alt=1;p.dash=3.68;draw();assert.equal(c.style.transform,first);
  if(n===1){
   assert(!far.equals(layer('horizon')),'stationary background');
   assert(!near.equals(layer('air')),'stationary foreground')
  }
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
 level=11;reset();draw();assert(!bplus.active&&!skyProps.active&&$('air').hidden);assert.equal(c.style.transform,'');assert.equal(stage.skyPads[0].x,70);
 level=1;reset();worldArt.begin();for(let i=0;i<30&&!bplus.active;i++){await delay();draw()}
 assert(bplus.active);state='ready';draw();assert(!bplus.active);assert.equal(stage.skyPads[1].y,327);
 console.log('B+ OK: ten stages, damage, victory projection, flight, dash, five layouts, inverse pad projection, reduced motion, world transitions');
})().catch(e=>{console.error(e);throw e});
`;
new Function('checks','require','process','__dirname',footer)(checks,require,process,__dirname);
