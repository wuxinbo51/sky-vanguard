-- Personal bests start with this release's real standings. The current reign
-- starts at observation, never at the timestamp of an unrelated past score.
create table game_rank_guest.sky_peak (
 player_hash text primary key, peak bigint not null check(peak>0)
);
create table game_rank_guest.sky_reign (
 singleton boolean primary key default true check(singleton),
 player_hash text not null, began timestamptz not null
);
alter table game_rank_guest.sky_peak enable row level security;
alter table game_rank_guest.sky_reign enable row level security;
revoke all on game_rank_guest.sky_peak,game_rank_guest.sky_reign from public,anon,authenticated;
grant select on game_rank_guest.sky_peak,game_rank_guest.sky_reign to service_role;

-- Keep the v2/v3 order including win priority, mode deduplication and ties.
create function game_rank_guest.sky_places_v4(p_scope text,p_chapter int,p_stage int)
returns table(pos bigint,pilot text,label text,wins int,points bigint)
language sql stable security invoker set search_path='' as $$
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
   count(*) filter(where won)::int as cleared,sum(score)::bigint as score,max(achieved_at) as since
  from best group by player_hash
 )
 select row_number() over(order by cleared desc,score desc,since,player_hash),
   player_hash,nickname,cleared,score from totals
$$;
revoke all on function game_rank_guest.sky_places_v4(text,int,int) from public,anon,authenticated;
grant execute on function game_rank_guest.sky_places_v4(text,int,int) to service_role;

create function game_rank_guest.sky_note_v4() returns void
language plpgsql security definer set search_path='' as $$
declare leader text;
begin
 perform pg_advisory_xact_lock(47520305);
 with placed as materialized (select * from game_rank_guest.sky_places_v4('all',0,0)),
 changes as (
  insert into game_rank_guest.sky_peak as h(player_hash,peak)
  select p.pilot,p.pos from placed p left join game_rank_guest.sky_peak k on k.player_hash=p.pilot
   where k.peak is null or p.pos<k.peak
  on conflict(player_hash) do update set peak=least(h.peak,excluded.peak)
 )
 select pilot into leader from placed where pos=1;
 if leader is null then delete from game_rank_guest.sky_reign;
 else
  insert into game_rank_guest.sky_reign as r(player_hash,began) values(leader,clock_timestamp())
  on conflict(singleton) do update set player_hash=excluded.player_hash,began=excluded.began
   where r.player_hash is distinct from excluded.player_hash;
 end if;
end
$$;
create function game_rank_guest.sky_changed_v4() returns trigger
language plpgsql security definer set search_path='' as $$
declare g text; m text;
begin
 if tg_op='DELETE' then g:=old.game;m:=old.mode;else g:=new.game;m:=new.mode;end if;
 if g='sky-vanguard' and m ~ '^(fail-)?(solo|duo)-(0[1-9]|[1-9][0-9]|100)$' then
  if tg_op='UPDATE' and new.score=old.score and new.achieved_at=old.achieved_at then return null;end if;
  perform game_rank_guest.sky_note_v4();
 end if;
 return null;
end
$$;
revoke all on function game_rank_guest.sky_note_v4(),game_rank_guest.sky_changed_v4() from public,anon,authenticated,service_role;
create trigger sky_history_v4 after insert or update of score,achieved_at or delete
 on game_rank_guest.scores for each row execute function game_rank_guest.sky_changed_v4();
select game_rank_guest.sky_note_v4();

-- Build public cards together with the visible page. No guest IDs, activity
-- timestamps, private local records or new player lookup endpoints.
create function public.sky_rank_board_v4(p_hash text,p_scope text,p_chapter int,p_stage int,p_offset int,p_limit int)
returns jsonb language sql stable security invoker set search_path='' as $$
 with places as materialized (select * from game_rank_guest.sky_places_v4(p_scope,p_chapter,p_stage)),
 mine as (select pos from places where pilot=p_hash),
 shown as (select * from places order by pos offset greatest(p_offset,0) limit greatest(0,least(50,p_limit))),
 nearby as (select p.* from places p,mine m where abs(p.pos-m.pos)<=2),
 wanted as (select * from shown union select * from nearby),
 overall as materialized (
  select * from places where p_scope='all' and p_chapter=0 and p_stage=0
  union all select * from game_rank_guest.sky_places_v4('all',0,0)
    where p_scope<>'all' or p_chapter<>0 or p_stage<>0
 ), runs as (
  select player_hash,mode,split_part(mode,'-',-1)::int lv,score,
   row_number() over(partition by mode order by score desc,achieved_at,player_hash) as place,
   count(*) over(partition by mode) as pilots
  from game_rank_guest.scores where game='sky-vanguard' and mode ~ '^(solo|duo)-(0[1-9]|[1-9][0-9]|100)$'
 ), featured as (
  select distinct on(player_hash) player_hash,mode,score,place,pilots from runs
   order by player_hash,place,pilots desc,score desc,lv,mode
 ), gold as (select player_hash,count(distinct lv) as crowns from runs where place=1 group by player_hash),
 stars as (select player_hash,count(distinct split_part(mode,'-',-1)) as amount from game_rank_guest.sky_ace group by player_hash),
 closest as (
  -- Only suggest a stage this player has completed, using that same mode.
  select mine_run.mode, champ.score - mine_run.score + 1 as need
  from runs mine_run join runs champ on champ.mode=mine_run.mode and champ.place=1
   join game_rank_guest.boards b on b.game='sky-vanguard' and b.mode=champ.mode
  where mine_run.player_hash=p_hash and mine_run.place>1 and champ.score<b.max_score
   and not exists(select 1 from runs owned where owned.player_hash=p_hash and owned.lv=mine_run.lv and owned.place=1)
  order by need,champ.pilots desc,mine_run.lv,mine_run.mode limit 1
 ), cards as (
  select w.pos as rank,w.label as nickname,w.wins as cleared,w.points as score,
   coalesce(w.pilot=p_hash,false) as is_me,o.wins,coalesce(s.amount,0) as stars,
   jsonb_build_object('rank',o.pos,'peak',least(k.peak,o.pos),'score',o.points,
    'crowns',coalesce(g.crowns,0),
    'held',case when o.pos=1 and r.began is not null then greatest(0,floor(extract(epoch from (statement_timestamp()-r.began)))::bigint) end,
    'lead',case when o.pos=1 and second.pos=2 then jsonb_build_object('wins',o.wins-second.wins,'points',o.points-second.points) end,
    'hunt',case when w.pilot=p_hash then (select to_jsonb(t) from closest t) end,
    'best',case when f.mode is not null then jsonb_build_object('mode',f.mode,'score',f.score,'rank',f.place,'pilots',f.pilots) end
   ) as card
  from wanted w join overall o on o.pilot=w.pilot
   left join overall second on second.pos=2 and o.pos=1
   left join game_rank_guest.sky_peak k on k.player_hash=w.pilot
   left join game_rank_guest.sky_reign r on r.player_hash=w.pilot
   left join gold g on g.player_hash=w.pilot left join stars s on s.player_hash=w.pilot
   left join featured f on f.player_hash=w.pilot
 )
 select jsonb_build_object('rows',coalesce((select jsonb_agg(c order by c.rank) from cards c where c.rank in (select pos from shown)),'[]'::jsonb),
   'me',(select to_jsonb(c) from cards c where is_me),'total',(select count(*) from places),
   'nearby',coalesce((select jsonb_agg(c order by c.rank) from cards c where c.rank in (select pos from nearby)),'[]'::jsonb))
$$;
revoke all on function public.sky_rank_board_v4(text,text,int,int,int,int) from public,anon,authenticated;
grant execute on function public.sky_rank_board_v4(text,text,int,int,int,int) to service_role;
