-- Fallback for a paired room that cannot get a usable peer route.
-- Both peers prove possession of their own token. Never expose the room token
-- to Realtime. No INSERT permission for notice topics and no stored game frames.
alter table sky_link_private.rooms add column bridge_tag text,add column bridge_until timestamptz;
create function public.sky_link_bridge(p_code text,p_token text) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare r sky_link_private.rooms%rowtype; tag text;
begin
 if p_code is null or p_code !~ '^[A-Z2-9]{6}$' or p_token is null or p_token !~ '^[a-f0-9]{32}$' then
  return jsonb_build_object('error','invalid');
 end if;
 perform pg_catalog.pg_advisory_xact_lock(617034);
 select * into r from sky_link_private.rooms where code=p_code and created_at>=now()-interval '10 minutes'
   and guest_token is not null and answer is not null and (p_token=host_token or p_token=guest_token) for update;
 if not found then return jsonb_build_object('error','room unavailable');end if;
 -- Leave headroom for lobby messages on the existing free project.
 if exists(select 1 from sky_link_private.rooms where code<>p_code and bridge_until>now()) then
  return jsonb_build_object('error','bridge busy');
 end if;
 tag:=coalesce(r.bridge_tag,replace(gen_random_uuid()::text,'-',''));
 -- A paired fallback may play more than ten minutes. Renew only a live
 -- lease and retire the obsolete connection descriptions on the first renewal.
 if r.bridge_tag is not null and r.bridge_until>now() and p_token=r.host_token and r.bridge_until<now()+interval '65 seconds' then
  update sky_link_private.rooms set created_at=now(),offer='v=0',answer='v=0',
    bridge_until=now()+interval '90 seconds' where code=p_code;
 else
  update sky_link_private.rooms set bridge_tag=tag,bridge_until=now()+interval '90 seconds' where code=p_code;
 end if;
 return jsonb_build_object('tag',tag);
end;
$$;
revoke all on function public.sky_link_bridge(text,text) from public,anon,authenticated;
grant execute on function public.sky_link_bridge(text,text) to service_role;

create function sky_link_private.valid_bridge(t text) returns boolean
language sql stable security definer set search_path='' as $$
 select t ~ '^wing:[0-9a-f]{32}$' and exists(
  select 1 from sky_link_private.rooms r where r.bridge_tag=substr(t,6) and r.bridge_until>now()
 );
$$;
revoke all on function sky_link_private.valid_bridge(text) from public;
grant execute on function sky_link_private.valid_bridge(text) to anon;
create policy "sky_bridge_rx" on realtime.messages for select to anon using
 (extension='broadcast' and topic=(select realtime.topic()) and (select sky_link_private.valid_bridge(realtime.topic())));
create policy "sky_bridge_tx" on realtime.messages for insert to anon with check
 (extension='broadcast' and topic=(select realtime.topic()) and (select sky_link_private.valid_bridge(realtime.topic())));
