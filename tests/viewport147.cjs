const fs=require('fs'),vm=require('vm'),assert=require('assert')
// Run with node tests/viewport147.cjs from the project root.
for (const entry of ['campaign.html','mobile-offline/index.html']) {
const source=fs.readFileSync(require('node:path').resolve(__dirname,'..',entry),'utf8')
assert(!source.includes('safe-area-inset-'),entry)
assert(source.includes('html.sky-installed body{overflow:visible}'),entry)
assert(source.includes('html.sky-installed #visibleViewport{position:fixed}'),entry)
assert(source.includes('html body #visibleViewport,html body{padding:0}'),entry)
assert(source.includes('data-sky-boot>') && source.includes('html[data-sky-boot] #visibleViewport{opacity:0;pointer-events:none}'))
assert(source.indexOf('id="s21overlay" data-home="flight"')>0)
for(const image of ['skyhall','skylogo','skyactions']){
 const href=(entry.startsWith('mobile')?'../':'')+'art-v112/'+image+'.webp'
 assert(source.includes('<link rel="preload" as="image" href="'+href+'">'))
}
assert(!source.includes('virtualLandscape')&&!source.includes('data-virtual-landscape'))
assert(source.includes('请横置手机'))
const code=source.split('<script>').at(-1).split('</script>')[0]
function check(mode,iw,ih,vw,vh,sw,sh,scale=1,editing=false){
 const elements={},noop=()=>{},build=()=>({style:{setProperty(k,v){this[k]=v}},dataset:{},clientWidth:iw,clientHeight:ih,classList:{add:noop,remove:noop,toggle:noop,contains:()=>mode!=='browser'},focus:noop,setAttribute:noop,appendChild:noop,getBoundingClientRect:()=>({x:0,y:0,width:iw,height:ih})})
 const el=id=>elements[id]??=build()
 const ctx={navigator:{standalone:mode==='app',maxTouchPoints:5},screen:{width:sw,height:sh},visualViewport:{height:vh,width:vw,offsetTop:0,offsetLeft:0,scale,addEventListener:noop},localStorage:{getItem:()=>null,setItem:noop},document:{documentElement:build(),activeElement:{matches:()=>editing},getElementById:el,createElement:build,addEventListener:noop},addEventListener:noop,matchMedia:q=>({matches:q.includes('portrait')?iw<ih:q.includes('standalone')?mode!=='browser':true}),innerWidth:iw,innerHeight:ih,getComputedStyle:()=>({paddingTop:0,paddingLeft:0,paddingRight:0,paddingBottom:0}),clearTimeout:noop,setTimeout:noop,requestAnimationFrame:noop}
 ctx.window=ctx
 // Model the landscape stage while checking controls independently of the orientation prompt, including the space taken by the HUD.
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
 assert.equal(el('sky21').inert,ih>iw)
 assert.equal(ctx.document.documentElement.dataset.turnPhone,ih>iw?'1':'0')
 const center=parseFloat(stage.style['--stick-x'])
 assert.equal(center,stage.skyStickX)
 assert(center-parseFloat(stage.style['--joy-size'])/2>=.06*w-1e-6)
 const unit=Math.min(1.3,w/736,h/350)
 const keys=['fire','dash','height','heal','repair','turret']
 for(const key of keys){
  const style=el('s21'+key).style
  assert(parseFloat(style.right)>=.06*w-1e-6)
  assert(parseFloat(style.right)+parseFloat(style.width)<w*.61)
  for(const prop of ['width','height','bottom','right'])assert.equal(style[prop],targets[key].style[prop])
 }
 assert.equal(parseFloat(el('s21fire').style.width),100*unit)
 assert(Math.abs(parseFloat(el('s21repair').style.right)-w*.06)<1e-6)

 const st=el('visibleViewport').style
 const before=[parseFloat(st['--vv-w']),parseFloat(st['--vv-h'])];
 if(!editing&&mode!=='browser'){
 const doc=ctx.document.documentElement
 assert.equal(parseFloat(doc.style['--app-width']),before[0])
 assert.equal(parseFloat(doc.style['--app-height']),before[1])
 ctx.innerHeight=iw;ctx.innerWidth=ih;hooks.orientationchange()
 assert.equal(parseFloat(st['--vv-w']),before[1]);assert.equal(parseFloat(st['--vv-h']),before[0])
 doc.clientHeight=iw;doc.clientWidth=ih;hooks.orientationchange();
 assert.equal(parseFloat(st['--vv-w']),before[1]);assert.equal(doc.dataset.turnPhone,iw<ih?'0':'1')
 ctx.innerWidth=doc.clientWidth=iw;ctx.innerHeight=doc.clientHeight=ih;ctx.document.scrollingElement.scrollTop=54;hooks.visibilitychange()
 assert.equal(ctx.document.scrollingElement.scrollTop,0);assert.equal(el('sky21').inert,iw<ih)
 if(sh>sw&&sw<550&&sh-Math.max(vh,vw)>0){
  const key=iw<ih?'offsetTop':'offsetLeft',axis=iw<ih?'--vv-y':'--vv-x'
  const delta=sh-Math.max(vh,vw),center=0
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
 assert.deepEqual(check(mode,w,h-gap,w,h-gap,w,h,1.02),[w,h]);assert.deepEqual(check(mode,h-gap,w,h-gap,w,w,h),[h,w])
}
assert.deepEqual(check('browser',353,768,353,714,353,768),[353,714])
assert.deepEqual(check('app',353,768,353,421,353,768,1,true),[353,421])
assert.deepEqual(check('standalone',768,921,768,921,768,1024),[768,921])
console.log('60 phone simulations + browser, keyboard, tablet OK')

}
