-- Use inside a rollback-only transaction, also when testing a pending migration.
set local lock_timeout='2s';
do $$
begin
 if has_function_privilege('anon','public.sky_link_v4(jsonb)','execute') or has_function_privilege('authenticated','public.sky_link_v4(jsonb)','execute') then raise exception 'RPC exposed';end if;
end $$;
set local role service_role;
do $$
declare
 h jsonb; g jsonb; resp jsonb; iv text:=replace(gen_random_uuid()::text,'-','');
 ht text:=replace(gen_random_uuid()::text,'-',''); gt text:=replace(gen_random_uuid()::text,'-','');
 rm text:=upper(substr(translate(ht,'01','xy'),1,6)); f jsonb; d jsonb;
begin
 h:=jsonb_build_object('action','presence','status','idle','name','test-host','id',replace(gen_random_uuid()::text,'-',''),'token',replace(gen_random_uuid()::text,'-',''),'feed',replace(gen_random_uuid()::text,'-',''));
 g:=jsonb_build_object('action','presence','status','idle','name','test-guest','id',replace(gen_random_uuid()::text,'-',''),'token',replace(gen_random_uuid()::text,'-',''),'feed',replace(gen_random_uuid()::text,'-',''));
 assert public.sky_link_v4(h) ? 'players';assert public.sky_link_v4(g) ? 'players';
 f:=h||jsonb_build_object('action','createInvite','room',rm,'roomToken',ht,'sdp','v=0 offer','target',g->>'id','invite',iv);
 assert public.sky_link_v4(f||jsonb_build_object('target',iv))->>'error'='player unavailable';
 assert not exists(select 1 from sky_link_private.rooms where code=rm);
 resp:=public.sky_link_v4(f);assert resp->>'ok'='true' and resp#>>'{_push,feed}'=g->>'feed' and resp#>>'{_push,body,id}'=iv;
 assert jsonb_array_length(public.sky_link_lobby('inbox',g->>'id',g->>'token')->'invites')=1;
 d:=g||jsonb_build_object('invite',iv,'action','seen');
 assert public.sky_link_v4(d)#>>'{_push,feed}'=h->>'feed';
 assert public.sky_link_v4(d||jsonb_build_object('token',ht))->>'error'='not authorized';
 d:=d||jsonb_build_object('roomToken',gt,'action','take');
 assert public.sky_link_v4(d||jsonb_build_object('id',h->>'id','token',h->>'token'))->>'error'='invite expired';
 resp:=public.sky_link_v4(d);assert resp->>'offer'='v=0 offer' and resp->>'room'=rm and resp#>>'{_push,feed}'=h->>'feed';
 assert public.sky_link_v4(d)->>'error'='invite expired';
 assert public.sky_link_signal('join',rm,iv)->>'error'='room full';
 f:=h||jsonb_build_object('code',rm,'token',ht,'action','offerMore','sdp','v=0 offer more');
 d:=g||jsonb_build_object('code',rm,'token',gt,'action','answer','sdp','v=0 answer');
 assert public.sky_link_v4(f||jsonb_build_object('token',gt))->>'error'='not authorized';
 assert public.sky_link_v4(d||jsonb_build_object('token',ht))->>'error'='not authorized';
 assert public.sky_link_v4(f)#>>'{_push,feed}'=g->>'feed';
 assert public.sky_link_v4(d||'{"action":"peek"}')->>'offer'='v=0 offer more';
 assert public.sky_link_v4(d)#>>'{_push,body,sdp}'='v=0 answer';
 assert public.sky_link_v4(f||'{"action":"poll"}')->>'answer'='v=0 answer';
 assert public.sky_link_v4(f||'{"action":"close"}')->>'ok'='true';
 assert public.sky_link_signal('join',rm,iv)->>'error'='room expired';
 assert public.sky_link_v4(f||'{"action":"create"}')->>'ok'='true';
 assert public.sky_link_v4(g) ? 'players';
 assert public.sky_link_v4(h||jsonb_build_object('action','invite','room',rm,'roomToken',ht,'target',g->>'id','invite',iv))->>'ok'='true';
 assert public.sky_link_v4(g||jsonb_build_object('action','decline','invite',iv))#>>'{_push,body,kind}'='decline';
 assert public.sky_link_v4(d||'{"action":"join"}')->>'offer'='v=0 offer more';
 assert public.sky_link_v4(d||'{"action":"close"}')->>'ok'='true';
end $$;
reset role;
-- No message is sent or stored. Use the installed SELECT expression on a
-- temporary relation because inactive Realtime tenants may have no partitions.
create temporary table test_link_feed (like realtime.messages including defaults) on commit drop;
alter table test_link_feed enable row level security;
grant select,insert on test_link_feed to anon;
do $$
declare expr text;
begin
 select qual into strict expr from pg_policies where schemaname='realtime' and tablename='messages'
   and policyname='sky_v4_receive' and cmd='SELECT' and 'anon'=any(roles);
 execute format('create policy receive on test_link_feed for select to anon using (%s)',expr);
 assert not exists(select 1 from pg_policies where schemaname='realtime' and tablename='messages'
   and policyname<>'sky_bridge_tx' and cmd in ('ALL','INSERT') and ('anon'=any(roles) or 'public'=any(roles)));
end $$;
-- The auth check can see only its own topic. A subscriber cannot broadcast.
select set_config('realtime.topic','sky4:'||replace(gen_random_uuid()::text,'-',''),true) is not null as scoped;
insert into test_link_feed(id,topic,extension,private,event,payload) values
 (gen_random_uuid(),realtime.topic(),'broadcast',true,'squad','{}'::jsonb),
 (gen_random_uuid(),'sky4:'||replace(gen_random_uuid()::text,'-',''),'broadcast',true,'squad','{}'::jsonb);
set local role anon;
do $$
begin
 assert (select count(*) from test_link_feed where event='squad')=1;
 begin
  insert into test_link_feed(id,topic,extension,private,event,payload) values
   (gen_random_uuid(),realtime.topic(),'broadcast',true,'squad','{}'::jsonb);
  raise exception 'unexpected write';
 exception when insufficient_privilege then null;
 end;
end $$;
reset role;
select current_setting('plpgsql.check_asserts') as assertions,'ok' as link_tests;
