// Generate the CloudBase release from the sole canonical campaign source.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'campaign.html'),'utf8'),rank=fs.readFileSync(path.join(root,'sky-rank.js'),'utf8');
const addon="<link rel=\"manifest\" href=\"./manifest.webmanifest\"><link rel=\"icon\" href=\"./icon.svg\"><meta name=\"apple-mobile-web-app-title\" content=\"苍穹行动\">";
if(!html.includes('</head>'))throw Error('Missing HTML head');
// The second entry is one level below the shared artwork and score. The
// effects bank lives inside the mobile release so it also ships standalone.
const mobile=html.replaceAll('art-v112/','../art-v112/')
 .replace(/href="(sky-\d+\.png|sky\.webmanifest)/g,'href="../$1')
 .replace("scoreRoot='audio/","scoreRoot='../audio/")
 .replace('src="mobile-offline/audio/','src="audio/')
 .replace('</head>',addon+'</head>');
const bank=mobile.match(/<script async src="(audio\/effects\d+\.js)"/);
if(!bank||!fs.existsSync(path.join(root,'mobile-offline',bank[1])))throw Error('Missing effects bank');
const files={'mobile-offline/index.html':mobile,'mobile-offline/sky-rank.js':rank};
for(const [file,content] of Object.entries(files)){const target=path.join(root,file);if(process.argv.includes('--check')){if(fs.readFileSync(target,'utf8')!==content)throw Error('Release drift: '+file)}else fs.writeFileSync(target,content);}
console.log('Sky Vanguard release mirrors in sync');
