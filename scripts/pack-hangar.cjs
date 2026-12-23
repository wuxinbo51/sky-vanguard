// Rebuild Android's network-independent hangar from the same three painting sources.
// Run with sharp installed, then node scripts/sync-release.cjs.
const fs=require('node:fs'),sharp=require('sharp');
process.chdir(require('path').resolve(__dirname,'..'));
function ramp(x,a,b){return Math.max(0,Math.min(1,(x-a)/(b-a)))}
async function plate(name,width,start=0,end=1){
 const file='art-v112/sky'+name+'.webp',src=sharp(file);
 const meta=await src.metadata(),left=Math.round(start*meta.width);
 const {data,info:{width:w,height:h}}=await src.extract({left,top:0,width:Math.round(end*meta.width)-left,height:meta.height})
  .resize(width).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=i/w,y=j/h,p=4*(j*w+i);
  let a;
  if(name==='hall'){
   // Paint over the template pilot name within the image, even at ultrawide aspect ratios.
   const mix=ramp(x,.57,.665)*ramp(y,.18,.113),v=ramp(y,0,.113);
   const ink=[9+7*v,31+9*v,51+11*v];
   for(let c=0;c<3;c++)data[p+c]=Math.round(data[p+c]*(1-mix)+ink[c]*mix);
   a=ramp(x,.085,.177)*ramp(y,1,.806)
  }else if(name==='logo'){
   a=ramp(x,0,.05)*ramp(x,.97,.86)*ramp(y,0,.11)*ramp(y,1,.88)
  }else if(start===0){
   a=ramp(x,0,.02)*ramp(x,.98,.89)*ramp(y,0,.08)*ramp(y,1,.91)
  }else{
   a=ramp(x,0,.08)*ramp(x,.98,.84)*ramp(y,0,.23)*ramp(y,1,.77)
  }
  data[p+3]=Math.round(a*255)
 }
 const out=await sharp(data,{raw:{width:w,height:h,channels:4}}).webp({quality:name==='hall'?79:89,alphaQuality:85,effort:6}).toBuffer();
 console.log(name,start,out.length);
 return 'url("data:image/webp;base64,'+out.toString('base64')+'")'
}
(async()=>{
 const css=[];
 for(const [id,...args] of [['flight','hall',1280],['title','logo',575],['solo','actions',646,0,.371],['ally','actions',536,.371,.679],['link','actions',558,.679,1]]){
  css.push(' --paint-'+id+':'+await plate(...args)+';')
 }
 const html=fs.readFileSync('campaign.html','utf8');
 const key=/\/\* BEGIN ANDROID PAINT \*\/[\s\S]*?\/\* END ANDROID PAINT \*\//;
 if(!key.test(html))throw Error('Missing paint block');
 fs.writeFileSync('campaign.html',html.replace(key,'/* BEGIN ANDROID PAINT */\n'+css.join('\n')+'\n/* END ANDROID PAINT */'))
})().catch(e=>{console.error(e);process.exitCode=1});
