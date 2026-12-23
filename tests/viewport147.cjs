const fs=require('fs'),vm=require('vm'),assert=require('assert')
// Run with node tests/viewport147.cjs from the project root.
for (const entry of ['campaign.html','mobile-offline/index.html']) {
const source=fs.readFileSync(require('node:path').resolve(__dirname,'..',entry),'utf8')
const androidInsets=source.match(/html\[data-sky-android\]\{[^}]*\}/)?.[0]||''
assert.deepEqual(androidInsets.match(/safe-area-inset-\w+/g),['safe-area-inset-left','safe-area-inset-right','safe-area-inset-bottom'],entry)
assert.deepEqual(source.replace(androidInsets,'').match(/safe-area-inset-\w+/g),['safe-area-inset-top'],entry)
assert(source.includes('padding-inline:max(6cqw,var(--sky-clear))'))
assert(source.includes('Math.max(sw*.06,statusClear)+joy/2'))
assert(source.includes('html.sky-installed body{overflow:visible}'),entry)
assert(source.includes('html.sky-installed #visibleViewport{position:absolute}'),entry)
assert(source.includes('html.sky-installed #skyGlass{display:block;position:fixed')&&!source.includes('data-turn-phone'),entry)
assert(source.includes('html body #visibleViewport[data-virtual-landscape="1"],html body{padding:0}'),entry)
assert(source.includes('data-sky-boot>') && source.includes('html[data-sky-boot] #visibleViewport{opacity:0;pointer-events:none}'))
assert(source.indexOf('id="s21overlay" data-home="flight"')>0)
const preloader=source.split('<script data-hangar-preload>')[1].split('</script>')[0]
for(const userAgent of ['Android','iPhone','Desktop']){
 const links=[]
 vm.runInNewContext(preloader,{navigator:{userAgent},document:{createElement:()=>({}),head:{appendChild:l=>links.push(l)}}})
 const expected=userAgent==='Android'?[]:['skyhall','skylogo','skyactions'].map(name=>({
  rel:'preload',as:'image',href:(entry.startsWith('mobile')?'../':'')+'art-v112/'+name+'.webp'
 }))
 assert.deepStrictEqual(links,expected)
}
const code=source.split('<script>').at(-1).split('</script>')[0]
function check(mode,iw,ih,vw,vh,sw,sh,scale=1,editing=false,inset=0,ua='iPhone',custom=false){
 const elements={},noop=()=>{},build=()=>({style:{setProperty(k,v){this[k]=v}},dataset:{},clientWidth:iw,clientHeight:ih,classList:{add:noop,remove:noop,toggle:noop,contains:()=>mode!=='browser'},focus:noop,setAttribute:noop,appendChild:noop,getBoundingClientRect:()=>({x:0,y:0,width:iw,height:ih})})
 const el=id=>elements[id]??=build()
 const preset={fire:[102,99,100],dash:[191,60,62],height:[108,191,60],heal:[39,186,58],repair:[-34,211,50],turret:[-34,272,50]}
 const ctx={navigator:{userAgent:ua,standalone:mode==='app',maxTouchPoints:5},screen:{width:sw,height:sh},visualViewport:{height:vh,width:vw,offsetTop:0,offsetLeft:0,scale,addEventListener:noop},localStorage:{getItem:()=>custom?JSON.stringify(preset):null,setItem:()=>assert.fail('fit changed storage')},document:{documentElement:build(),activeElement:{matches:()=>editing},getElementById:el,createElement:build,addEventListener:noop},addEventListener:noop,matchMedia:q=>({matches:q.includes('portrait')?iw<ih:q.includes('standalone')?mode!=='browser':true}),innerWidth:iw,innerHeight:ih,getComputedStyle:()=>({getPropertyValue:key=>key==='--sky-status'?inset+'px':'',paddingTop:0,paddingLeft:0,paddingRight:0,paddingBottom:0}),clearTimeout:noop,setTimeout:noop,requestAnimationFrame:noop}
 ctx.window=ctx
 // Model the landscape stage after CSS rotation, including the space taken by the HUD.
 const stage=el('battleStage'),w=Math.max(iw,ih),h=Math.floor(.91*Math.min(iw,ih))
 stage.clientWidth=w;stage.clientHeight=h;stage.querySelectorAll=()=>[]
 const targets={}
 el('padEditor').appendChild=node=>{targets[node.dataset.key]=node}

 const hooks={};ctx.addEventListener=ctx.document.addEventListener=(k,fn)=>hooks[k]=fn;
 ctx.requestAnimationFrame=fn=>{fn();return 0};ctx.dispatchEvent=noop;ctx.Event=class {};
 let revealed=false
 ctx.document.documentElement.removeAttribute=k=>{
   if(k!=='data-sky-boot')return
   assert(el('visibleViewport').style['--vv-w'] && el('visibleViewport').style['--vv-h'])
   revealed=true
 }
 ctx.history={scrollRestoration:'auto'}
 ctx.document.scrollingElement={scrollTop:54,scrollLeft:0}
 vm.runInNewContext(code,ctx)
 assert.equal(ctx.document.scrollingElement.scrollTop,editing||mode==='browser'?54:0)
 assert(revealed)
 const center=parseFloat(stage.style['--stick-x'])
 assert.equal(center,stage.skyStickX)
 assert(center-parseFloat(stage.style['--joy-size'])/2>=.06*w-1e-6)
 const unit=Math.min(1.3,w/736,h/350)
 const locked=mode!=='browser'&&iw<ih&&iw<550&&(mode==='app'||ua==='iPhone')
 const androidClear=ua==='Android'&&ih>iw&&inset>0?Math.min(.14*w,inset+6):0
 const rail=locked?Math.min(w*.115,Math.max(w*.095,inset+w*.019)):androidClear
 const initial=()=>parseFloat(ctx.document.documentElement.style['--sky-clear'])
 assert.equal(initial(),rail)
 assert(center-parseFloat(stage.style['--joy-size'])/2>=rail-1e-6)
 const keys=['fire','dash','height','heal','repair','turret']
 // Approved C positions and the unchanged V0.15.6 hit diameters.
 const expected=custom?keys.map(k=>preset[k]):[[102,99,100],[191,60,62],[108,191,60],[39,186,58],[-37,211,50],[-37,272,50]]
 const boxes=[]
 for(const [i,key] of keys.entries()){
  const style=el('s21'+key).style
  const [x,y,d]=expected[i],left=x<0
  for(const prop of ['width','height','bottom','left','right'])assert.equal(style[prop],targets[key].style[prop])
  assert.equal(parseFloat(style.width),d*unit)
  assert.equal(style.height,style.width)
  const edge=parseFloat(left?style.left:style.right)
  const cy=parseFloat(style.bottom)+d*unit/2
  assert(Math.abs(edge-(Math.max(w*.06-18*unit,rail-9*unit)+(Math.abs(x)-d/2)*unit))<1e-6)
  assert(Math.abs(cy-(left?h-(350-y)*unit:y*unit))<1e-6)
  assert(edge>=rail-1e-6);assert(edge>=w*.049&&cy>=d*unit/2&&cy+d*unit/2<h)
  if(left)assert(cy-d*unit/2>h*.29+parseFloat(stage.style['--joy-size'])/2+7*unit)
  const cx=left?edge+d*unit/2:w-edge-d*unit/2
  for(const [a,b,z] of boxes)assert(Math.max(Math.abs(a-cx),Math.abs(b-cy))>=((d+z)/2+7)*unit-1e-6)
  boxes.push([cx,cy,d])
 }

 const turretLeft=()=>parseFloat(el('s21turret').style.left)
 const oldLeft=turretLeft(),mapWidth=stage.style['--map-w']
 const st=el('visibleViewport').style
 const before=[parseFloat(st['--vv-w']),parseFloat(st['--vv-h'])];
 if(!editing&&mode!=='browser'){
 const doc=ctx.document.documentElement
 assert.equal(parseFloat(doc.style['--app-width']),iw<ih?before[1]:before[0])
 assert.equal(parseFloat(doc.style['--app-height']),iw<ih?before[0]:before[1])
 ctx.innerHeight=iw;ctx.innerWidth=ih;hooks.orientationchange()
 assert.equal(parseFloat(st['--vv-w']),before[0]);assert.equal(parseFloat(st['--vv-h']),before[1])
 doc.clientHeight=iw;doc.clientWidth=ih;hooks.orientationchange();
 if(locked||androidClear){
  assert.equal(initial(),0);assert(turretLeft()<oldLeft)
  assert.equal(stage.style['--map-w'],mapWidth)
 }
 assert.equal(parseFloat(st['--vv-w']),before[0]);assert.equal(el('visibleViewport').dataset.virtualLandscape,iw<ih?'0':'1')
 ctx.innerWidth=doc.clientWidth=iw;ctx.innerHeight=doc.clientHeight=ih;ctx.document.scrollingElement.scrollTop=54;hooks.visibilitychange();assert.equal(initial(),rail);assert.equal(turretLeft(),oldLeft)
 assert.equal(ctx.document.scrollingElement.scrollTop,0)
 if(sh>sw&&sw<550&&sh-Math.max(vh,vw)>0){
  const key=iw<ih?'offsetTop':'offsetLeft',axis=iw<ih?'--vv-y':'--vv-x'
  const delta=sh-Math.max(vh,vw),center=iw<ih?sh/2:0
  ctx.visualViewport[key]=delta;hooks.pageshow()
  assert.equal(parseFloat(st[axis]),center+delta)
  ctx.visualViewport[key]=0;hooks.pageshow()
  assert.equal(parseFloat(st[axis]),center)
 }
 }
 const style=el('visibleViewport').style
 return [parseFloat(style['--vv-w']),parseFloat(style['--vv-h'])]
}
for(let [w,h] of [[353,768],[393,852],[402,874],[440,956],[375,812]])for(let mode of ['app','standalone'])for(let gap of [0,54,62]){
 assert.deepEqual(check(mode,w,h-gap,w,h-gap,w,h,1.02),[h,w]);assert.deepEqual(check(mode,h-gap,w,h-gap,w,w,h),[h,w])
}
assert.deepEqual(check('browser',353,768,353,714,353,768),[714,353])
assert.deepEqual(check('app',353,768,353,421,353,768,1,true),[421,353])
assert.deepEqual(check('standalone',768,921,768,921,768,1024),[921,768])
for(const inset of [0,47,59,62,75,130]){
  assert.deepEqual(check('app',402,874,402,874,402,874,1,false,inset),[874,402])
  assert.deepEqual(check('app',874,402,874,402,402,874,1,false,inset),[874,402])
}
for(const inset of [0,62,170]){
 check('standalone',402,874,402,874,402,874,1,false,inset,'Android')
}
check('app',402,874,402,874,402,874,1,false,62,'iPhone',true)
console.log(entry,'60 phone simulations, 12 status bar cases, Android, browser, keyboard, tablet OK')

}
