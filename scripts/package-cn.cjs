// CloudBase: project root ./, no install command, node scripts/package-cn.cjs,
// output ./dist-cn, route /skyvanguard. Branch cn-stable is advanced manually.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
process.chdir(path.join(__dirname,'..'));
const dest='dist-cn', read=f=>fs.readFileSync(f,'utf8');
const html=read('campaign.html');
assert(html.includes("TRACE_VERSION='0.18.6'"));
assert(html.includes('sky.webmanifest?v=143'));
const game=html.replace('sky.webmanifest?v=143','manifest.webmanifest?v=186');
const manifest=JSON.parse(read('mobile-offline/manifest.webmanifest'));
assert.equal(manifest.start_url,'./index.html');
manifest.icons=[...JSON.parse(read('sky.webmanifest')).icons,...manifest.icons];
fs.mkdirSync(dest,{recursive:true});
const files=['sky-180.png','sky-192.png','sky-512.png','sky-rank.js','mobile-offline/audio/effects167.js'];
files.push(...[
 "art-v112/city-sky.webp",
 "art-v112/crowns.webp",
 "art-v112/fortress.webp",
 "art-v112/jade-dragon.webp",
 "art-v112/jade-garden.webp",
 "art-v112/medals.webp",
 "art-v112/podium134.webp",
 "art-v112/runway137.webp",
 "art-v112/salute165.png",
 "art-v112/skills.webp",
 "art-v112/skyactions.webp",
 "art-v112/skyboard137.webp",
 "art-v112/skygarden.webp",
 "art-v112/skyhall.webp",
 "art-v112/skylogo.webp",
 "art-v112/skylost.webp",
 "art-v112/skypause.webp",
 "art-v112/skypilot.webp",
 "art-v112/skyreturn.webp",
 "art-v112/skysetting.webp",
 "art-v112/skyvictory.webp",
 "art-v112/skywin.webp",
 "art-v112/squadron.webp",
 "art-v112/w10-sky.webp",
 "art-v112/w3-sky.webp",
 "art-v112/w4-sky.webp",
 "art-v112/w5-sky.webp",
 "art-v112/w6-sky.webp",
 "art-v112/w7-sky.webp",
 "art-v112/w8-sky.webp",
 "art-v112/w9-sky.webp",
 "art-v112/wingmen137.webp",
 "audio/sky166/ace.mp3",
 "audio/sky166/flight.mp3",
 "audio/sky166/gold.mp3",
 "audio/sky166/hangar.mp3",
 "audio/sky166/laurels.mp3",
 "audio/sky166/silver.mp3",
 "audio/sky166/storm.mp3",
 "audio/sky166/summit.mp3"
]);
assert(files.length>=45);
for(const file of files){const target=dest+'/'+file;fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(file,target)}
for(const file of ['sw.js','icon.svg'])fs.copyFileSync('mobile-offline/'+file,dest+'/'+file);
fs.writeFileSync(dest+'/manifest.webmanifest',JSON.stringify(manifest,null,2));
fs.writeFileSync(dest+'/index.html',game);
console.log('Sky Vanguard V0.18.6 ready, '+(files.length+4)+' files');
