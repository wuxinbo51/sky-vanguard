-- V0.17.0. Keep old clients on sky_link_lobby / sky_link_signal.
-- The private feed is an independent one-lobby random capability, never an id,
-- player credential, room code or room token. Only the Edge service publishes.
alter table sky_link_private.lobby_players add column notice_feed text;
alter table sky_link_private.rooms add column host_feed text, add column guest_feed text;
create policy "sky_v4_receive" on realtime.messages for select to anon
 using (extension='broadcast' and topic=(select realtime.topic())
 and (select realtime.topic()) ~ '^sky4:[0-9a-f]{32}$');

create function public.sky_link_v4(p jsonb) returns jsonb
 language plpgsql security invoker set search_path='' as $$
declare
 a text:=p->>'action'; uid text:=p->>'id'; tok text:=p->>'token';
 v_code text:=p->>'code'; feed text:=p->>'feed'; rid text:=p->>'roomToken';
 iv text:=p->>'invite'; target text:=p->>'target'; sdp text:=p->>'sdp';
 data jsonb; tmp jsonb; notice jsonb; dest text; who text;
 rr sky_link_private.rooms%rowtype;
begin
 if tok is null or tok !~ '^[a-f0-9]{32}$' or feed is null or feed !~ '^[a-f0-9]{32}$' then
  return jsonb_build_object('error','invalid');
 end if;
 if a='presence' then
  data:=public.sky_link_lobby(a,uid,tok,p->>'name',p->>'status');
  if not data ? 'error' then
   update sky_link_private.lobby_players set notice_feed=feed where id=uid and token=tok and notice_feed is distinct from feed;
  end if;
  return data;
 elsif a in ('createInvite','invite','take','decline','seen') then
  select nickname into who from sky_link_private.lobby_players
   where id=uid and token=tok and seen_at>=now()-interval '60 seconds';
  if not found then return jsonb_build_object('error','not authorized');end if;
  if iv is null or iv !~ '^[a-f0-9]{32}$' then return jsonb_build_object('error','invalid');end if;
  if a in ('createInvite','invite','take') and (rid is null or rid !~ '^[a-f0-9]{32}$') then
   return jsonb_build_object('error','invalid');
  end if;
  if a in ('createInvite','invite') then
   v_code:=p->>'room';
   if a='createInvite' then
    data:=public.sky_link_signal('create',v_code,rid,sdp);
    if data ? 'error' then return data;end if;
    update sky_link_private.rooms set host_feed=feed where rooms.code=v_code and host_token=rid;
   end if;
   data:=public.sky_link_lobby('invite',uid,tok,null,null,target,v_code,rid,iv);
   if data ? 'error' then raise exception using errcode='P4100';end if;
   select notice_feed into dest from sky_link_private.lobby_players where id=target;
   notice:=jsonb_build_object('kind','invite','id',iv,'name',who);
  else
   select r.host_feed,r.code into dest,v_code from sky_link_private.lobby_invites i
   join sky_link_private.rooms r on r.code=i.room
   where i.recipient=uid and i.id=iv and i.created_at>=now()-interval '45 seconds'
     and r.guest_token is null and r.created_at>=now()-interval '10 minutes' for update of i;
   if not found then return jsonb_build_object('error','invite expired');end if;
   if a='seen' then data:=jsonb_build_object('ok',true);
   elsif a='decline' then data:=public.sky_link_lobby(a,uid,tok,p_invite=>iv);
   else
    -- Both steps commit together. A losing guest cannot consume an invite or get stuck busy.
    data:=public.sky_link_lobby('accept',uid,tok,p_invite=>iv);
    if data ? 'error' then raise exception using errcode='P4100';end if;
    tmp:=public.sky_link_signal('join',v_code,rid);
    if tmp ? 'error' then data:=tmp;raise exception using errcode='P4100';end if;
    update sky_link_private.rooms r set guest_feed=feed where r.code=v_code and guest_token=rid;
    data:=data||tmp;
   end if;
   notice:=jsonb_build_object('kind',a,'id',iv,'code',v_code,'name',who);
  end if;
 elsif a in ('create','join','poll','answer','close') then
  data:=public.sky_link_signal(a,v_code,tok,sdp);
  if data ? 'error' then return data;end if;
  if a='create' then
   update sky_link_private.rooms r set host_feed=feed where r.code=v_code and host_token=tok;
  elsif a='join' then
   update sky_link_private.rooms r set guest_feed=feed where r.code=v_code and guest_token=tok returning host_feed into dest;
   notice:=jsonb_build_object('kind','joined','code',v_code);
  elsif a='answer' then
   select host_feed into dest from sky_link_private.rooms r where r.code=v_code and guest_token=tok;
   notice:=jsonb_build_object('kind','answer','code',v_code,'sdp',sdp);
  elsif a='close' then
   delete from sky_link_private.lobby_invites where room=v_code;
  end if;
 elsif a in ('offerMore','peek') then
  select * into rr from sky_link_private.rooms r where r.code=v_code and created_at>=now()-interval '10 minutes' for update;
  if not found then return jsonb_build_object('error','room expired');end if;
  if a='peek' and rr.guest_token=tok then return jsonb_build_object('offer',rr.offer);end if;
  if a<>'offerMore' or rr.host_token<>tok or sdp is null or left(sdp,3)<>'v=0' or length(sdp)>24000 then
   return jsonb_build_object('error','not authorized');
  end if;
  update sky_link_private.rooms r set offer=sdp where r.code=v_code;
  dest:=rr.guest_feed;notice:=jsonb_build_object('kind','offer','code',v_code,'sdp',sdp);
  data:=jsonb_build_object('ok',true);
 else return jsonb_build_object('error','invalid');
 end if;
 -- The Edge function consumes this envelope and never returns it to a browser.
 if dest ~ '^[a-f0-9]{32}$' and notice is not null and not data ? 'error' then
  data:=data||jsonb_build_object('_push',jsonb_build_object('feed',dest,'body',notice));
 end if;
 return data;
exception when sqlstate 'P4100' then return data;
end;
$$;
revoke all on function public.sky_link_v4(jsonb) from public,anon,authenticated;
grant execute on function public.sky_link_v4(jsonb) to service_role;
