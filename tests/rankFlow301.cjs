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
for(const file of ['supabase/migrations/20261231221500_sky_rank_v2.sql','tests/rank301.sql']){await db.exec(fs.readFileSync(file,'utf8'));console.log(file,'OK')}
const edge=require('./rankEdge301.cjs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const handler=edge(async(url,opts)=>{
 const func=url.split('/').at(-1),args=JSON.parse(opts.body);
 if(func==='game_rank_guest_rename')return Response.json(0);
 assert(['sky_rank_board_v2','sky_rank_sync_v2'].includes(func));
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
await db.exec('rollback');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage']});
try{
 for(const [w,h,n] of [[844,390,1],[667,320,2],[390,844,3],[568,320,4],[1280,720,5]]){
 const file=n===3?'mobile-offline/index.html':'campaign.html',html=fs.readFileSync(file,'utf8')
 .replace('function loop(t){',`
 window.gameEnd=(n,s,win=true,ai=false)=>{
 level=n;link=null;coopMode=ai;state='play';clearDebrief();reset();clearTouch();sound=musicOn=cloudEnabled=false;
 progress.unlocked=100;progress.selected=n;modeUI();time=90;kills=win?N:N-2;score=s;
 finish(win,win?'':'基地失守');closeSalute();resultReadyAt=0
 };
 window.gameState=()=>[state,level];function loop(t){return;`)
 .replace('reset();cloudInit();audioLabel();','reset();cloudEnabled=false;audioLabel();');
 const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'});
 let errors=[],calls=[],offline=false,lag=0;
 p.setDefaultTimeout(25000);p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.addInitScript(n=>{
  Object.defineProperty(navigator,'standalone',{value:true});
  const put=(k,v)=>localStorage.setItem('sky-vanguard.rank.v1.'+k,v);
  put('token',String(n).repeat(64));put('name','无畏飞行员');
  if(!localStorage.getItem('initialized')){
   put('pending',JSON.stringify({'solo-01':17000}));localStorage.setItem('initialized',1);
   localStorage.setItem('sky-vanguard.campaign.v1',JSON.stringify({unlocked:3,selected:1,cleared:{1:{score:17000}},coopCleared:{2:{score:15000},3:{score:19999}},failed:{4:12300}}));
   localStorage.setItem('sky-vanguard.playtest.v1',JSON.stringify([{id:'old',result:'win',summary:{mode:'ai_duo',level:2,score:15000},frames:[{s:15000}]},{id:'other',result:'win',summary:{mode:'real_duo',level:3,score:19999},frames:[{s:19999}]}]));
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
 await p.locator('#skyRankOpen').tap();await wait();await snap('board');
 assert.equal(await p.locator('[data-sr=overall]').getAttribute('aria-pressed'),'true');
 assert.equal(await p.locator('[data-sr=recover]').innerText(),'找回 1 项');
 if(n===1){p.once('dialog',d=>d.accept());await tap('recover');await drain();
   assert(calls.some(c=>c.items?.['duo-02']===15000));assert(!calls.some(c=>c.items?.['duo-03']===19999));
await p.waitForTimeout(330)}
 await tap('around');await wait();assert.equal(await p.locator('.sr-row.sr-me').count(),1);
 if(n===1)await snap('near');
 await tap('chapter');await wait();await tap('duo');await wait();await tap('forward');await wait();
 await tap('stage');await wait();await tap('solo');await wait();await snap('single');
 await tap('close');
 await db.exec("update game_rank_guest.scores set last_submit=now()-interval '10 seconds'");
 await p.evaluate(()=>gameEnd(1,21620));await drain();await snap('win');
 assert.match(await p.locator('#skyRankDelta').innerText(),/本关新高/);
 await p.evaluate(()=>gameEnd(18,17500,true,true));await drain();await snap('mid');
 await p.locator('#s21rReplay').tap();assert.deepEqual(await p.evaluate(()=>gameState()),['play',18]);
 await p.evaluate(()=>gameEnd(90,23100));await drain();await snap('late');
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
 assert.deepEqual(errors,[]);console.log('PASS',w,h,file);await p.close();
 }
}finally{await b.close()}
await db.close()})().catch(e=>{console.error(e.stack,e.where,e.detail);process.exitCode=1});
