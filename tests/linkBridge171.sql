-- Run in a rollback-only transaction. No channel or identity is made public.
set local role service_role;
do $$
declare
 ht text:=replace(gen_random_uuid()::text,'-','');gt text:=replace(gen_random_uuid()::text,'-','');
 rm text:=upper(substr(translate(ht,'01','xy'),1,6)); route text;
begin
 assert public.sky_link_signal('create',rm,ht,'v=0 test') ? 'ok';
 assert public.sky_link_bridge(rm,ht) ? 'error';
 assert public.sky_link_signal('join',rm,gt) ? 'offer';
 assert public.sky_link_bridge(rm,gt) ? 'error';
 assert public.sky_link_signal('answer',rm,gt,'v=0 test') ? 'ok';
 assert public.sky_link_bridge(rm,replace(gen_random_uuid()::text,'-','')) ? 'error';
 route:=public.sky_link_bridge(rm,gt)->>'tag';
 assert route is not null and route<>gt and route<>ht and length(route)=32;
 assert public.sky_link_bridge(rm,ht)->>'tag'=route;
 update sky_link_private.rooms set bridge_until=now()+interval '40 seconds' where code=rm;
 assert public.sky_link_bridge(rm,ht)->>'tag'=route;
 assert (select offer='v=0' and answer='v=0' from sky_link_private.rooms where code=rm);
 perform set_config('sky.test_path','wing:'||route,true);
 perform set_config('sky.test_room',rm,true);
 perform set_config('sky.test_token',ht,true);
end $$;
reset role;
do $$
begin
 assert not has_function_privilege('anon','public.sky_link_bridge(text,text)','execute');
 assert not has_function_privilege('authenticated','public.sky_link_bridge(text,text)','execute');
end $$;
create temporary table test_link_rx (like realtime.messages including defaults) on commit drop;
alter table test_link_rx enable row level security;
grant select,insert on test_link_rx to anon;
do $$
declare rx text; tx text;
begin
 select qual into strict rx from pg_policies where schemaname='realtime' and tablename='messages' and policyname='sky_bridge_rx';
 select with_check into strict tx from pg_policies where schemaname='realtime' and tablename='messages' and policyname='sky_bridge_tx';
 execute format('create policy receive on test_link_rx for select to anon using (%s)',rx);
 execute format('create policy transmit on test_link_rx for insert to anon with check (%s)',tx);
end $$;
set local role anon;
do $$
declare t text;
begin
 foreach t in array array['sky4:'||replace(gen_random_uuid()::text,'-',''),'wing:'||replace(gen_random_uuid()::text,'-','')] loop
  perform set_config('realtime.topic',t,true);
  begin
   insert into test_link_rx(id,topic,extension,private,event,payload) values (gen_random_uuid(),t,'broadcast',true,'pkt','{}'::jsonb);
   raise exception 'unexpected write';
  exception when insufficient_privilege then null;
  end;
 end loop;
 perform set_config('realtime.topic',current_setting('sky.test_path'),true);
 insert into test_link_rx(id,topic,extension,private,event,payload) values (gen_random_uuid(),realtime.topic(),'broadcast',true,'pkt','{}'::jsonb);
 assert (select count(*) from test_link_rx)=1;
end $$;
set local role service_role;
do $$
begin
 assert public.sky_link_signal('close',current_setting('sky.test_room'),current_setting('sky.test_token')) ? 'ok';
end $$;
set local role anon;
do $$
begin
 assert (select count(*) from test_link_rx)=0;
end $$;
reset role;
select 'ok' as bridge;
