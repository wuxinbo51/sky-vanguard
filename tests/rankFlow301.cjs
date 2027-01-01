// Offline only. Requires @electric-sql/pglite and Playwright. No live fetch or writes.
const {PGlite}=require('@electric-sql/pglite'),fs=require('fs');
const db=new PGlite();
(async()=>{await db.exec(`
create role service_role;create role anon; create role authenticated; create schema game_rank_guest;
create table game_rank_guest.boards(game text,mode text,max_score int,primary key(game,mode));
create table game_rank_guest.scores(game text,mode text,player_hash text,nickname text,score int,achieved_at timestamptz default now(),last_submit timestamptz default now(),primary key(game,mode,player_hash),foreign key(game,mode) references game_rank_guest.boards);
insert into game_rank_guest.boards select 'sky-vanguard',v||to_char(i,'FM00') ,10000 from generate_series(1,99) i,unnest(array['solo-','fail-solo-','duo-','fail-duo-']) v;
insert into game_rank_guest.boards select 'sky-vanguard',v||'100',10000 from unnest(array['solo-','fail-solo-','duo-','fail-duo-']) v;
-- Local test double of the shared score store. All changes live in memory.
create function public.game_rank_guest_submit(p_game text,p_mode text,p_hash text,p_nickname text,p_score integer) returns boolean
language plpgsql set search_path='' as $stub$
begin
 if p_score>(select max_score from game_rank_guest.boards where game=p_game and mode=p_mode) then raise exception 'ceiling';end if;
 insert into game_rank_guest.scores as s (game,mode,player_hash,nickname,score) values(p_game,p_mode,p_hash,p_nickname,p_score)
 on conflict(game,mode,player_hash) do update set score=greatest(s.score,p_score),last_submit=now()
 where now()-s.last_submit>interval '3 seconds';
 return found;
end;
$stub$;
`);
for(const file of ['supabase/migrations/20261231221500_sky_rank_v2.sql','tests/rank301.sql','supabase/migrations/20261231225000_sky_honors_v3.sql','tests/honors303.sql','supabase/migrations/20261231235900_sky_flight_cards_v4.sql','tests/flightCards305.sql','supabase/migrations/20270101000500_sky_livery_310.sql']){await db.exec(fs.readFileSync(file,'utf8'));console.log(file,'OK')}
const edge=require('./rankEdge301.cjs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const handler=edge(async(url,opts)=>{
 const func=url.split('/').at(-1),args=JSON.parse(opts.body);
 if(func==='game_rank_guest_rename')return Response.json(0);
 assert(['sky_rank_board_v4','sky_rank_board_v2','sky_rank_sync_v2','sky_rank_board_v3','sky_rank_sync_v3','sky_career_v3','sky_rank_board_v5','sky_set_wing'].includes(func));
 const {rows}=await db.query('select public.'+func+'('+Object.keys(args).map((x,i)=>x+'=> $'+(i+1)).join(',')+') as result',Object.values(args).map(v=>v!==null&&typeof v==='object'?JSON.stringify(v):v));
 return Response.json(rows[0].result);
});
await db.exec("insert into game_rank_guest.scores(game,mode,nickname,player_hash,score) select 'sky-vanguard','solo-01',(array['云海飞行员','逐风','夜航小队','星野 · 蓝','天空守望者','白隼','山海之间','神域','深蓝','将军','风暴猎手','飞越星海'])[i],lpad(i::text,64,'0'),24150-i*1150 from generate_series(1,12)i");
// Verify two complete sync passes leave the same bests on all 100 stages.
await db.exec('begin');
const all=Array.from({length:100},(_,i)=>['solo-'+String(i+1).padStart(2,'0'),11000+10*i]);
for(const again of [false,true])for(let i=0;i<100;i+=24){
 const batch=Object.fromEntries(all.slice(i,i+24));
 const res=await handler(new Request('https://example.invalid',{method:'POST',body:JSON.stringify({action:'sync',game:'sky-vanguard',mode:'overall',token:'f'.repeat(64),nickname:'离线测试',items:batch})}));
 const body=await res.json();assert.equal(body.accepted.length,Object.keys(batch).length);assert.equal(body.improved.length,again?0:Object.keys(batch).length)
}
const call=async body=>(await handler(new Request('https://example.invalid',{method:'POST',body:JSON.stringify({game:'sky-vanguard',mode:'overall',token:'f'.repeat(64),...body})}))).json();
const oldBoard=await call({action:'list',cards:true,honors:true});
assert.equal((await call({action:'wing',wing:41})).ok,true);
const dressed=await call({action:'list',cards:true,honors:true,wings:true});
assert.equal(dressed.me.wing,41);
assert.equal(dressed.nearby.find(x=>x.is_me).wing,41);
const plain=d=>JSON.parse(JSON.stringify(d,(k,v)=>['held','wing'].includes(k)?undefined:v));assert.deepEqual(plain(dressed),plain(oldBoard));
assert(!JSON.stringify(dressed).includes('player_hash'));
assert.equal((await call({action:'wing',wing:0})).ok,true);
assert.equal((await call({action:'list',cards:true,honors:true,wings:true})).me.wing,0);
assert.equal((await call({action:'wing',wing:22,token:'c'.repeat(64)})).ok,false);
console.log('Aircraft across v4/v5: no score or rank differences, no unranked writes');
await db.exec('rollback');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage']});
try{
 for(const [w,h,n] of [[844,390,1],[667,320,2],[390,844,3],[568,320,4],[1280,720,5]]){
 const file=n===3?'mobile-offline/index.html':'campaign.html',html=fs.readFileSync(file,'utf8')
 .replace('function loop(t){',`
 window.gameEnd=(n,s,win=true,ai=false,armor=4,hold=false)=>{
 level=n;link=null;coopMode=ai;state='play';clearDebrief();reset();clearTouch();sound=musicOn=cloudEnabled=false;
 progress.unlocked=100;progress.selected=n;modeUI();traceBegin();time=90;kills=win?N:N-2;score=s;p.hp=armor;
 if(n===18){interceptCount=4;resonanceCount=1;recording.metrics.counts.elite_down=1}
 finish(win,win?'':'基地失守');if(!hold){closeSalute();resultReadyAt=0}
 };
 window.roomCase=()=>{link={role:'host',created:true,connected:true,compatible:true,stage:1,peerName:'飞越云海的王牌飞行员',peerReady:true,peerHonor:8};setLinkPanel(true)};
 window.gameState=()=>[state,level];function loop(t){return;`)
 .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();');
 const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'});
 let errors=[],calls=[],offline=false,lag=0;
 p.setDefaultTimeout(25000);p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.addInitScript(n=>{
  Object.defineProperty(navigator,'standalone',{value:true});
  const put=(k,v)=>localStorage.setItem('sky-vanguard.rank.v1.'+k,v);
  put('token',(localStorage.getItem('another')?'a':String(n)).repeat(64));put('name','无畏飞行员');
  if(!localStorage.getItem('initialized')){
   put('pending',JSON.stringify({'solo-01':17000}));localStorage.setItem('initialized',1);
   localStorage.setItem('sky-vanguard.campaign.v1',JSON.stringify({unlocked:3,selected:1,cleared:{1:{score:17000}},coopCleared:{2:{score:15000},3:{score:19999}},failed:{4:12300}}));
   localStorage.setItem('sky-vanguard.playtest.v1',JSON.stringify(n===5?[{id:'priorgrade',result:'win',summary:{mode:'solo',level:1,score:17000,hp:4,base:4},frames:[{s:17000}]}]:[{id:'old',result:'win',summary:{mode:'ai_duo',level:2,score:15000},frames:[{s:15000}]},{id:'other',result:'win',summary:{mode:'real_duo',level:3,score:19999},frames:[{s:19999}]}]));
  }
 },n);
 await p.route('**/*',async r=>{
 const u=new URL(r.request().url());
 if(u.pathname.endsWith('/sky-rank')){
  if(offline)return r.abort();
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  const body=r.request().postData();calls.push(JSON.parse(body));
  if(lag)await new Promise(done=>setTimeout(done,lag));
  const resp=await handler(new Request(u,{method:'POST',body,headers:{origin:'https://wuxinbo51.github.io'}}));
  return r.fulfill({headers,status:resp.status,contentType:'application/json',body:await resp.text()});
 }
 if(u.host!=='game.test'||(!process.env.SKY_SHOTS&&/webp$/.test(u.pathname)))return r.abort();
 if(u.pathname.endsWith('.html'))return r.fulfill({contentType:'text/html',body:html});
 let f=path.resolve('.'+u.pathname);
 return f.startsWith(process.cwd()+'/')&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort()
 });
 const wait=async()=>p.waitForFunction(()=>document.querySelector('[data-sr=page]')?.textContent!=='—');
 const tap=async s=>p.locator('[data-sr="'+s+'"]').tap();
 const snap=async s=>{if(!process.env.SKY_SHOTS)return;await p.waitForTimeout(540);await p.screenshot({path:path.join(process.env.SKY_SHOTS,'view-'+n+s+'.png')})};
 const drain=async()=>p.waitForFunction(()=>localStorage.getItem('sky-vanguard.rank.v1.pending')==='{}',{},{polling:60});
 await p.goto('https://game.test/'+file);await drain();
 await snap('home');
 await p.locator('#skyHonors').tap();await snap('gallery');
 const hc=k=>p.locator('[data-hc="'+k+'"]');
 assert.equal(await p.locator('.hc-medal').count(),8);
 assert.equal(await hc('wins').innerText(),'通关 3 / 100');
 await p.locator('.hc-medal[data-number="8"]').tap();
 assert.equal(await hc('name').innerText(),'苍穹传奇');await snap('legend');
 await hc('personal').tap();await snap('record');await hc('next').tap();await hc('duo').tap();
 assert.equal(await hc('stage').inputValue(),'2');
 assert.match(await hc('sync').innerText(),/找回 1 项/);
 if(n===5)await hc('sync').tap();else {await hc('exit').tap();await p.locator('#skyRankOpen').tap()}
 await wait();await snap('board');assert(await p.locator('.sr-row .hc-jet[data-wing-art]').count());
 const ac=key=>p.locator('#skyPilot305 .ac-'+key);
 await p.locator('.sr-row').first().tap();await snap('card');assert.equal(await p.locator('.ac-flight[data-wing-art]').count(),1);
 assert.equal(await ac('head').locator('small').first().innerText(),'全服冠军');
 assert.match(await ac('note').innerText(),/守榜/);
 await ac('close').tap();assert(await p.locator('#sky-rank-dialog').isVisible());
 await tap('myCard');await p.waitForFunction(()=>document.querySelector('.ac-head').innerText.includes('第'));
 assert.equal(await ac('hunt').isVisible(),true);
 await snap('mine');assert.match(await ac('stats').innerText(),/最高名次/);
 if(n===1){
  await ac('hunt').tap();await wait();assert.equal(await p.locator('[data-sr=level]').inputValue(),'1');
  await tap('overall');await wait();await tap('all');await wait();
 }else await ac('close').tap();
 assert.equal(await p.locator('[data-sr=overall]').getAttribute('aria-pressed'),'true');
 assert.equal(await p.locator('[data-sr=recover]').innerText(),'找回 1 项');
 if(n===5){
   p.once('dialog',d=>d.accept());await tap('recover');await drain();await p.waitForTimeout(300);
   assert(calls.some(c=>c.marks?.['solo-01']?.[1]===4));
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sky-vanguard.rank.v1.aces303'))['solo-01']),1);
 }
 if(n===1){p.once('dialog',d=>d.accept());await tap('recover');await drain();
   assert(calls.some(c=>c.items?.['duo-02']===15000));assert(!calls.some(c=>c.items?.['duo-03']===19999));
await p.waitForTimeout(330)}
 await tap('around');await wait();assert.equal(await p.locator('.sr-row.sr-me').count(),1);
 if(n===1)await snap('near');
 await tap('chapter');await wait();await tap('duo');await wait();await tap('forward');await wait();
 await tap('stage');await wait();await tap('solo');await wait();await snap('single');
 await tap('overall');await wait();await tap('all');await wait();
 await p.locator('.sr-row').first().tap();await ac('best').tap();await wait();
 assert.equal(await p.locator('[data-sr=stage]').getAttribute('aria-pressed'),'true');
 await tap('close');
 if(n===5)await db.exec("delete from game_rank_guest.scores where mode<>'solo-01'");
 await db.exec("update game_rank_guest.scores set last_submit=now()-interval '10 seconds'");
 await p.evaluate(()=>gameEnd(1,21620));await drain();await snap('win');
 if(n===2)assert(await p.evaluate(()=>{
  const bar=document.getElementById('flightReport'),flight=document.getElementById('svFlyby');
  if(!flight||bar.hidden)return false;
  const a=bar.getBoundingClientRect(),b=flight.getBoundingClientRect();
  return a.bottom<=b.y||b.bottom<=a.y||a.right<=b.x||b.right<=a.x
 }),'rank animation covers equip / replay');
 assert.equal(await p.evaluate(()=>SkyRank.publicTier()),1);
 if(n===2){
   assert.match(await p.locator('#skyRankDelta.hc-climb').innerText(),/→/);
   assert.equal(await p.locator('#svFlyby').getAttribute('data-kind'),'climb');
 }
 await p.locator('#hcResult').tap();
 assert.equal(await hc('stars').innerText(),'S 级 1 / 100');await snap('first');await hc('exit').tap();
 assert.match(await p.locator('#skyRankDelta').innerText(),/本关新高/);
 await p.evaluate(()=>gameEnd(18,17500,true,true));await drain();await snap('mid');
 if(n===5)assert.equal(await p.locator('#svFlyby').getAttribute('data-kind'),'gold');
 assert.equal(await p.locator('#s21rMedals span i').count(),5);
 assert.match(await p.locator('#s21rMedals span i').first().evaluate(el=>getComputedStyle(el).backgroundImage),/medals303.webp/);
 if(n===2)assert.equal(await p.locator('#svFlyby').getAttribute('data-kind'),'podium');
 await p.locator('#s21rReplay').tap();assert.deepEqual(await p.evaluate(()=>gameState()),['play',18]);
 await p.evaluate(()=>gameEnd(90,23100));await drain();await snap('late');
 if(n===5)assert.equal(await p.locator('#skyRankDelta.hc-climb').count(),0);
 await p.evaluate(()=>gameEnd(76,12110,false));await drain();await snap('fail');
 if(n===1){
   offline=true;await p.evaluate(()=>gameEnd(3,17600,true,true));
   await p.waitForFunction(()=>document.getElementById('skyRankDelta').textContent.includes('重试'));
   assert.equal(await p.evaluate(()=>SkyRank.isBusy()),false);
   offline=false;await p.reload();await drain();
   assert(calls.some(c=>c.items?.['duo-03']===17600));
   await p.locator('#skyRankOpen').tap();await wait();
   await tap('close');lag=270;await p.evaluate(()=>{gameEnd(5,11000);gameEnd(5,18120)});
   await p.waitForTimeout(920);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sky-vanguard.rank.v1.pending'))['solo-05']),18120);
   await drain();assert.match(await p.locator('#skyRankDelta').innerText(),/7,120/);lag=0;
 }
 if(n===2||n===3||n===4){
   const queued=Object.fromEntries(Array.from({length:7},(_,i)=>['solo-'+String(i+1).padStart(2,'0'),17000]));
   await p.evaluate(q=>localStorage.setItem('sky-vanguard.rank.v1.pending',JSON.stringify(q)),queued);
   await p.reload();await drain();
   assert.equal(await p.evaluate(()=>SkyRank.publicTier()),2);
   await p.locator('#skyHonors').tap();assert.equal(await hc('name').innerText(),'精英飞行员');await snap('elite');
   await hc('card').tap();await p.waitForFunction(()=>document.querySelector('.ac-head').innerText.includes('第'));await snap('careerCard');
   await ac('close').tap();assert(await hc('exit').isVisible());await hc('exit').tap();
   await p.evaluate(()=>gameEnd(8,18500));await drain();
   assert.equal(await p.evaluate(()=>SkyRank.publicTier()),3);
   assert.match(await p.locator('#hcResult.hc-earned').innerText(),/云海先锋/);
   await snap('newTier');await p.locator('#hcResult').tap();await snap('unlocked');await hc('exit').tap();
   await p.reload();await drain();
   await snap('ranked');await p.locator('#skyRankOpen').tap();await wait();await snap('rankedBoard');await tap('close');
   await p.evaluate(()=>roomCase());await snap('room');
   assert.equal(await p.locator('#s21teamHost .hc-room').innerText(),'云海先锋');
   assert.equal(await p.locator('#s21teamGuest .hc-room').innerText(),'苍穹传奇');
   assert(await p.locator('.team-slot:has(.hc-room)>div').evaluateAll(els=>els.every(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.parentElement.clientHeight+1)));
   if(n===4){
    await p.evaluate(()=>{
      const pref='sky-vanguard.rank.v1.',q={},m={};
      for(let i=1;i<100;i++){const k='solo-'+String(i).padStart(2,'0');q[k]=19500;m[k]=[4,4]}
      localStorage.setItem(pref+'pending',JSON.stringify(q));localStorage.setItem(pref+'marks303',JSON.stringify(m));
    });
    await db.exec("update game_rank_guest.scores set last_submit=now()-interval '10 seconds'");
    await p.reload();await drain();assert.equal(await p.evaluate(()=>SkyRank.publicTier()),6);
    await p.evaluate(()=>gameEnd(100,30000,true,false,2));await drain();
    assert.equal(await p.evaluate(()=>SkyRank.publicTier()),7);
    assert.match(await p.locator('#hcResult.hc-earned').innerText(),/神域征服者/);
    await p.evaluate(()=>gameEnd(100,28200));await drain();
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sky-vanguard.rank.v1.confirmed'))['solo-100']),30000);
    assert.equal(await p.evaluate(()=>SkyRank.publicTier()),8);
    assert.match(await p.locator('#hcResult.hc-earned').innerText(),/苍穹传奇/);
    await snap('legendWin');await p.locator('#hcResult').tap();await snap('full');
    assert.equal(await hc('stars').innerText(),'S 级 100 / 100');await hc('card').tap();
    await p.waitForFunction(()=>document.querySelector('.ac-head').innerText.includes('第'));
    await snap('legendCard');await ac('close').tap();await hc('exit').tap();
   }
  }
 if(n===5){
  await p.evaluate(()=>{localStorage.clear();localStorage.setItem('initialized','true');localStorage.setItem('another','1')});
  await p.reload();await p.waitForFunction(()=>document.querySelector('#skyHonors')&&!document.querySelector('#sky-rank-identity'));
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.evaluate(()=>gameEnd(1,5000));await drain();
  assert.equal(await p.evaluate(()=>SkyRank.publicTier()),1);
  assert.match(await p.locator('#hcResult.hc-earned').innerText(),/初露锋芒/);
  assert.equal(await p.locator('#svFlyby').getAttribute('data-kind'),'debut');
  assert.equal(await p.locator('.sv-rival,.sv-wisp').count(),0);
  await snap('rookie');await p.emulateMedia({reducedMotion:'no-preference'});
  // A real debrief holds the salute for 2100 ms. The rank animation must
  // wait for that banner, and never take control of the next sortie.
  await p.evaluate(()=>gameEnd(2,14002,true,false,4,true));await drain();
  assert.equal(await p.locator('#svFlyby').count(),0);
  await p.locator('#svFlyby').waitFor({state:'visible'});
  assert.equal(await p.locator('#svFlyby').getAttribute('data-kind'),'podium');
  assert.equal(await p.locator('#s21overlay[data-wrap]').count(),0);
  await p.locator('#s21rReplay').tap();
  assert.equal(await p.locator('#svFlyby').count(),0);
  assert.deepEqual(await p.evaluate(()=>gameState()),['play',2]);
  for(let j=3;j<=5;j++){await p.evaluate(k=>gameEnd(k,14000+k),j);await drain()}
  assert.match(await p.locator('#hcResult.hc-earned').innerText(),/精英飞行员/);
  await snap('fifth');
  await p.locator('#s21rReplay').tap();assert.equal(await p.locator('#svFlyby').count(),0);
 }
 assert.deepEqual(errors,[]);console.log('PASS',w,h,file);await p.close();
 }
}finally{await b.close()}
await db.close()})().catch(e=>{console.error(e.stack,e.where,e.detail);process.exitCode=1});
