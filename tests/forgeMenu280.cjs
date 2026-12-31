// Offline campaign, pause and result text fixtures in three aspect ratios.
const fs=require('node:fs'),{chromium}=require('playwright');
const {load,shot,file}=require('./android189.cjs');
const assert=require('node:assert/strict');
const html=fs.readFileSync(file,'utf8')
.replace('function loop(t){', `
window.mapsTest=(n,perfect)=>{
 level=n;link=null;coopMode=false;state='ready';clearDebrief();reset();clearTouch();
 progress.unlocked=81;progress.selected=n;
 for(let j=71;j<=80;j++){
  progress.cleared[j]={score:1,bestTime:1};progress.medals[j]=perfect===3?[forge.mark(j)[0],'机械蓝钻']:perfect?[forge.mark(j)[0],forge.mastery(j)[0],...(perfect===2?['机械蓝钻','完美通关',...(j%5?['双态机师']:[])]:[])]:[]
 }
 $('overlay').style.display='grid';showHangar('maps');
};
window.pauseTest=(n,perfect)=>{
 level=n;link=null;coopMode=false;state='play';clearDebrief();reset();clearTouch();
 progress.unlocked=81;progress.selected=n;
 progress.medals[n]=perfect===3?[forge.mark(n)[0],'机械蓝钻']:perfect?[forge.mark(n)[0],forge.mastery(n)[0]]:[];
 pause();
 if(perfect){
  clearDebrief();state='play';
  if(perfect===2){
   for(let j=71;j<=80;j++)if(j!==n)progress.medals[j]=['机械蓝钻'];
   const a=forge.snapshot();a[1]=forge.mark(n)[1];a[2]=forge.mastery(n)[2];a[5]=forge.diamond(n)[1];if(n%5)a[6]=[0,2,2,3,0,1,1,1];forge.read(a)
  }
  finish(true);closeSalute()
 }
};
function loop(t){return;`)
.replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();').replace(/<script src="sky-rank\.js[^>]+><\/script>/,'');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-accelerated-2d-canvas','--no-sandbox']});
 try{
 const {p,close}=await load(browser,'appleApp',file,{html,init:()=>{}});
 await p.waitForFunction(()=>!!window.mapsTest);
 for(const motion of ['no-preference','reduce']){
 await p.emulateMedia({reducedMotion:motion});
 for(const dim of [[936,432],[393,852],[700,343]]){
  await p.setViewportSize({width:dim[0],height:dim[1]});await p.waitForTimeout(470);
  for(const kind of ['maps','pause'])for(const perfect of [false,true,2,3])for(let n=71;n<=80;n++){
   const rects=await p.evaluate(({kind,perfect,n})=>{
    window[kind+'Test'](n,perfect);
    const ids=kind==='maps'?['s21desc','s21campaignProgress']:['s21rZone','s21rMission'];
    const panel=document.getElementById(kind==='maps'?'s21tideMap':'s21tidePrize');
    if(kind==='maps'||perfect){
     const elements=['.sea-title','.sea-run','.sea-tip'];
     if(kind==='maps')elements.push('.sea-insignia');
     if(panel.hidden||panel.querySelectorAll('.sea-stone').length!==10)throw Error('missing honor '+kind);
     if(perfect===2){
      if(n%5&&(!panel.querySelector('.sea-stone.chosen.paired')||kind==='maps'&&!panel.textContent.includes('8/8')))throw Error('missing switches '+n);
      if(panel.dataset.crown!=='true'||!panel.textContent.includes('天工之冠'))throw Error('missing crown');
      if(kind==='maps'&&document.querySelectorAll('#campaignSelect [data-honor]').length!==10)throw Error('missing stage badges');
     }
     for(const part of elements){
      const k=panel.querySelector(part),rect=k.getBoundingClientRect();
      if(!rect.width||k.scrollWidth>panel.clientWidth+1||rect.left<-.5||rect.top<-.5||
         rect.right>innerWidth+.5||rect.bottom>innerHeight+.5)throw Error('honor clips '+part+' '+k.textContent+' '+JSON.stringify(rect))
     }
    }else if(!panel.hidden)throw Error('prize visible on pause');
    return ids.map(id=>document.getElementById(id)).map(x=>{
     // The animated ::before star expands by 20%. Measure the text itself
     // in viewport coordinates so its halo does not count as a clipped line.
     const box=x.getBoundingClientRect(),range=document.createRange();
     range.selectNodeContents(x);
     const text=range.getBoundingClientRect();
     return [x.id,x.textContent,x.offsetWidth,x.scrollWidth,box.width,box.height,text.width,text.height]
    })
   },{kind,perfect,n});
   if(kind==='maps'&&perfect&&perfect!==3)assert(rects[1][1].includes('精通 10/10'),JSON.stringify(rects));
   if(perfect===3&&kind==='maps'){
    assert(rects[0][1].includes('精通 · ')&&!rects[0][1].includes('蓝钻'),JSON.stringify(rects));
    assert(rects[1][1].includes('◆ 10/10'))
   }
   if(perfect===2){
    assert(rects[0][1].includes('蓝钻'),JSON.stringify(rects));
    if(kind==='maps')assert(rects[1][1].includes('◆ 10/10')&&rects[1][1].includes('完美 10/10'))
   }
   for(const r of rects)if(!r[2]||r[2]<r[3]-1||r[4]+1<r[6]||r[5]+1<r[7])assert.fail('Overflow '+JSON.stringify({dim,kind,perfect,n,r}));
   if(n===74&&dim[0]===936&&perfect===2&&kind==='maps')await shot(p,'forge-map-drives');
   if(n===75&&dim[0]===936){
    await p.waitForTimeout(kind==='pause'&&perfect===2?670:100);
    await shot(p,'forge-menu-'+kind+perfect)
   }
  }
  console.log('Checked',dim,motion)
 }
 }
 await close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
