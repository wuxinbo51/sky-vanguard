// node tests/salute165.cjs [campaign.html | mobile-offline/index.html]
const checks=String.raw`
sound=musicOn=false;level=1;state='play';reset();worldArt.begin();
(async()=>{
 await endAtlas.decode();await delay();draw();await delay();
 assert(endAtlas.width===560&&endAtlas.height===472);
 const el=$('salute');el.clientWidth=852;el.clientHeight=393;
 for(const win of [true,false]){
  level=1;state='play';reset();p.energy=4;time=80;kills=win?N:N-3;
  if(!win)base.hp=0;
  state=win?'win':'lost';draw();debrief(state,win?'':'能源基地被摧毁');
  assert(resultLocked()&&salute.won===win);salute.quiet=false;
  const frames=[];
  for(const ms of [0,165,380,660,1200,salute.limit-160]){
   drawSalute(salute.start+ms);
   assert(el.width===1305&&el.height===602);
   const pic=el.toBuffer('image/png');frames.push(pic.length);
   if(dump)fs.writeFileSync('/tmp/'+state+ms+'.png',pic)
  }
  assert(new Set(frames).size===frames.length);
  assert(+$('salute').style.opacity<1&&+$('salute').style.opacity>0);
  assert.equal($('overlay').dataset.reveal,'1');
  assert.equal(salute.outcome,win?'最后一波已击退':'基地已被摧毁')
  const next=$('start');next.contains=t=>t===next;let blocked=0;
  const ev={button:0,detail:1,target:next,preventDefault(){},stopImmediatePropagation(){blocked++}};
  inputHooks.pointerdown(ev);inputHooks.click(ev);assert.equal(blocked,1);
  closeSalute();resultReadyAt=0;inputHooks.click(ev);assert.equal(blocked,2);
  inputHooks.pointerdown(ev);inputHooks.click(ev);assert.equal(blocked,2);
  console.log(state,frames)
 }
 clearDebrief();debrief('pause');assert(!salute);
 battleOver(false,'双机均坠毁');assert.equal(salute.outcome,'双机均坠毁');
 salute.quiet=true;
 for(const [w,h] of [[768,353],[812,375],[852,393],[874,402],[956,440],[1024,768],[640,360]]){
  el.clientWidth=w;el.clientHeight=h;
  drawSalute(salute.start+180);const a=el.toBuffer('image/png');drawSalute(salute.start+1300);assert(a.equals(el.toBuffer('image/png')));
  assert(Math.abs(el.width/el.height-w/h)<.005)
 }
 clearDebrief();assert(!salute&&!resultLocked()&&!$('overlay').dataset.wrap);
 for(const won of [true,false]){
  level=2;state='play';coopMode=true;link=mock('host');Object.assign(link,{started:true,connected:true,round:2});reset();
  if(!won)secondary.hp=0;
  finish(won,won?'':'能源基地被摧毁');assert(salute&&salute.won===won);
  const snap=JSON.parse(JSON.stringify(linkSnapshot()));
  clearDebrief();link=mock('guest');link.connected=true;applyLinkSnapshot(link,snap);
  assert(link.started&&salute&&salute.won===won);
  if(!won)assert.equal(salute.outcome,'基地已被摧毁');
  draw();drawSalute(salute.start+900);
  const same=salute;applyLinkSnapshot(link,{...snap,seq:snap.seq+1});assert(same===salute);
  clearDebrief()
 }
 console.log('Dual-base host / guest outcomes and duplicate snapshots OK')
 console.log('Reduced motion, pause, input guard, resized viewports and cleanup OK')
})()
`
const fs=require('fs'),vm=require('vm'),{createCanvas}=require('@napi-rs/canvas'),canvas=createCanvas(1404,648);canvas.getContext('2d').scale(1.5,1.5)
let noop=()=>{},els={},el=id=>els[id]??=new Proxy({style:{setProperty:noop,removeProperty:noop},dataset:{},getContext:()=>canvas.getContext('2d'),classList:{add:noop,toggle:noop,remove:noop},querySelector:el,querySelectorAll:()=>[],getBoundingClientRect:()=>({width:936,height:432,x:0,y:0}),hidden:true,value:'',innerHTML:''},{get:(a,k)=>a[k]??noop})
let inputHooks={}
let ctx={inputHooks,console,URL,URLSearchParams,location:new URL('https://local.invalid/'),performance,navigator:{},localStorage:{getItem:()=>null,setItem:noop},document:{body:el('body'),createElement:el,querySelector:el,getElementById:el,addEventListener:noop,querySelectorAll:()=>[]},setTimeout:noop,setInterval:noop,addEventListener:noop,requestAnimationFrame:noop,clearTimeout:noop,clearInterval:noop,innerWidth:936,innerHeight:432,matchMedia:()=>({matches:false,addEventListener:noop})}
els["#s21horizon"]=createCanvas(1404,648);
els['#s21canvas']=canvas;canvas.style={};canvas.focus=noop;canvas.addEventListener=noop;
els['#s21salute']=createCanvas(1,1);Object.assign(els['#s21salute'],{style:{},setAttribute:noop});
ctx.dump=process.env.DUMP_SALUTE==='1';ctx.window=ctx
ctx.document.addEventListener=(name,fn,capture)=>{if(capture&&String(fn).includes('freshPress'))inputHooks[name]=fn}
const file=process.argv[2]||require('node:path').resolve(__dirname,'../campaign.html'),path=require('path')
const src=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0]
const {Image,loadImage}=require('@napi-rs/canvas')
ctx.Image=class extends Image{set src(s){super.src=fs.readFileSync(path.join(path.dirname(file),s))}}
Object.assign(ctx,{fs,canvas,assert:require('assert'),delay:()=>new Promise(r=>setTimeout(r,90)),clearInterval:noop,clearTimeout:noop})
ctx.document.createElement=(name)=>name==='canvas'?createCanvas(1,1):el(name)
ctx.matchMedia=()=>({matches:true,addEventListener:noop})
const session=src.match(/const session=({role,code,token:randomHex.*?});/)[1].replace("randomHex()","'test'")
vm.runInNewContext(src.slice(0,src.indexOf('reset();cloudInit()'))+'const mock=(role,code="TEST22")=>('+session+');'+checks+'})();',ctx)
