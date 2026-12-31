// A defender used to bounce its rounds off a metal corner forever on wave 8.
// Exercise the complete stage, including the guest packet checks in the fixture suite.
const {execFileSync}=require('node:child_process');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const script=join(__dirname,'neonFlights270.cjs');
const entry=process.argv[2]||'campaign.html';
function sorties(seeds,style,mode){
 const rows=execFileSync(process.execPath,[script,entry,64,seeds,style,10,mode],{
  encoding:'utf8',maxBuffer:8*1024*1024
 }).trim().split('\n').map(line=>JSON.parse(line));
 assert.equal(rows.length,seeds.split(',').length);
 return rows
}
const [regression]=sorties('1710','late','solo');
assert.equal(regression.state,'win');
assert.equal(regression.kills,60);
assert(regression.time<160);
console.log('PASS courier lane and return fire at wave 8',regression.time);
if(process.env.NEON_EXTENDED){
 const seeds=Array.from({length:60},(_,i)=>i+3101).join(',');
 for(const mode of ['solo','ai'])for(const style of ['late','gem']){
  const sample=sorties(seeds,style,mode);
  const wins=sample.filter(q=>q.state==='win');
  assert(wins.length&&sample.every(q=>q.time<240));
  if(style==='gem')assert(wins.some(q=>q.diamond));
  console.log('PASS',style,mode,'finished',sample.length,'wins',wins.length,'blue',wins.filter(v=>v.diamond).length)
 }
}
