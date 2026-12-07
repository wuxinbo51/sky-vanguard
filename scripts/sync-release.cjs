// Generate the CloudBase release from the sole canonical campaign source.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'campaign.html'),'utf8'),rank=fs.readFileSync(path.join(root,'sky-rank.js'),'utf8');
const addon="<link rel=\"manifest\" href=\"./manifest.webmanifest\"><link rel=\"icon\" href=\"./icon.svg\"><meta name=\"apple-mobile-web-app-title\" content=\"苍穹行动\">";
if(!html.includes('</head>'))throw Error('Missing HTML head');
const files={'mobile-offline/index.html':html.replace('</head>',addon+'</head>'),'mobile-offline/sky-rank.js':rank};
for(const [file,content] of Object.entries(files)){const target=path.join(root,file);if(process.argv.includes('--check')){if(fs.readFileSync(target,'utf8')!==content)throw Error('Release drift: '+file)}else fs.writeFileSync(target,content);}
console.log('Sky Vanguard release mirrors in sync');
