-- Existing rows, identities, rate limit and first-achieved timestamps stay intact.
-- Generous sanity ceilings, not in-game targets or a replacement for replay validation.
with stage as (
 select mode,split_part(mode,'-',-1)::int lv from game_rank_guest.boards
 where game='sky-vanguard' and mode ~ '^(fail-)?(solo|duo)-(0[1-9]|[1-9][0-9]|100)$'
)
update game_rank_guest.boards b
 set max_score=100000 + case when lv%5=0 then 50000 else 0 end + case when lv>30 then 50000 else 0 end
 from stage where b.game='sky-vanguard' and b.mode=stage.mode;

create or replace function public.sky_rank_board_v2(p_hash text,p_scope text,p_chapter int,p_stage int,p_offset int,p_limit int)
returns jsonb language sql stable security invoker set search_path = '' as $$
 with eligible as (
  select s.player_hash,s.nickname,s.score,s.achieved_at,s.last_submit,s.mode,
   split_part(s.mode,'-',-1)::int as lv, s.mode not like 'fail-%' as won
  from game_rank_guest.scores s
  where s.game='sky-vanguard' and s.mode ~ '^(fail-)?(solo|duo)-(0[1-9]|[1-9][0-9]|100)$'
   and (p_scope='all' or split_part(s.mode,'-',-2)=p_scope)
 ), best as (
  select distinct on(player_hash,lv) * from eligible
   where (p_stage=0 or (lv=p_stage and won)) and (p_chapter=0 or (lv-1)/10+1=p_chapter)
   order by player_hash,lv,won desc,score desc,achieved_at,mode
 ), totals as (
  select player_hash,(array_agg(nickname order by last_submit desc,mode))[1] as nickname,
   count(*) filter(where won)::int as cleared,sum(score) as score,max(achieved_at) as since
  from best group by player_hash
 ), ranked as (
  select row_number() over(order by cleared desc,score desc,since,player_hash) as rank,
   nickname,cleared,score,coalesce(player_hash=p_hash,false) as is_me
  from totals
 ), mine as (select * from ranked where is_me),
 page as (select * from ranked order by rank offset greatest(p_offset,0) limit greatest(0,least(p_limit,50)))
 select jsonb_build_object('rows',coalesce((select jsonb_agg(page order by rank) from page),'[]'::jsonb),
   'me',(select to_jsonb(mine) from mine),'total',(select count(*) from ranked),
   'nearby',coalesce((select jsonb_agg(r order by r.rank) from ranked r,mine m where abs(r.rank-m.rank)<=2),'[]'::jsonb))
$$;

-- Only the current single result gets before/after feedback. Recovery is separate.
create or replace function public.sky_rank_sync_v2(p_hash text,p_nickname text,p_items jsonb,p_focus text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
 item record; previous int; before_rank int; accepted text[]:='{}'; improved text[]:='{}'; blocked text[]:='{}';
 cur int; board jsonb; outcome boolean; amount int;
begin
 if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_nickname is null or char_length(btrim(p_nickname)) not between 1 and 12
  or p_nickname ~ '[[:cntrl:]]' or jsonb_typeof(p_items) is distinct from 'object' then raise exception 'invalid submission'; end if;
 select count(*) into amount from jsonb_object_keys(p_items);
 if amount not between 1 and 24 or (p_focus is not null and (amount<>1 or not (p_items ? p_focus))) then raise exception 'invalid batch'; end if;
 perform pg_advisory_xact_lock(hashtextextended('sky-vanguard/'||p_hash,0));
 if p_focus is not null then
  before_rank:=(public.sky_rank_board_v2(p_hash,'all',0,0,0,0)#>>'{me,rank}')::int;
 end if;
 for item in select j.key as mode, j.value as points,b.max_score as cap
  from jsonb_each(p_items) j left join game_rank_guest.boards b on b.game='sky-vanguard' and b.mode=j.key order by j.key
 loop
  if item.cap is null or item.mode !~ '^(fail-)?(solo|duo)-(0[1-9]|[1-9][0-9]|100)$' or
     jsonb_typeof(item.points)<>'number' or item.points::text !~ '^[0-9]{1,7}$' then
    blocked:=array_append(blocked,item.mode); continue;
  end if;
  cur:=item.points::text::int;
  if cur>item.cap then blocked:=array_append(blocked,item.mode);continue;end if;
  select score into previous from game_rank_guest.scores
    where game='sky-vanguard' and mode=item.mode and player_hash=p_hash;
  if previous is null or previous<cur then
   outcome:=public.game_rank_guest_submit('sky-vanguard',item.mode,p_hash,p_nickname,cur);
   if not outcome then continue; end if;
   improved:=array_append(improved,item.mode);
  end if;
  accepted:=array_append(accepted,item.mode);
 end loop;
 if p_focus is not null and p_focus=any(accepted) then
  board:=public.sky_rank_board_v2(p_hash,'all',0,0,0,0);
 end if;
 return jsonb_build_object('ok',true,'accepted',accepted,'improved',improved,'blocked',blocked,
   'oldBest',previous,'beforeRank',before_rank,'me',board->'me','nearby',board->'nearby');
end
$$;
revoke all on function public.sky_rank_board_v2(text,text,int,int,int,int),public.sky_rank_sync_v2(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.sky_rank_board_v2(text,text,int,int,int,int),public.sky_rank_sync_v2(text,text,jsonb,text) to service_role;
