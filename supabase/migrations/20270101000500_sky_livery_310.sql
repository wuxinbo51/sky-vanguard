-- Optional appearance only. Older boards, score submission and honor proofs are unchanged.
create table game_rank_guest.sky_livery(
 player_hash text primary key,
 wing smallint not null check(wing between 0 and 41)
);
alter table game_rank_guest.sky_livery enable row level security;
revoke all on game_rank_guest.sky_livery from public,anon,authenticated;
grant select,insert,update on game_rank_guest.sky_livery to service_role;

create function public.sky_set_wing(p_hash text,p_wing int)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
 if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' or p_wing is null or p_wing not between 0 and 41
  or not exists(select 1 from game_rank_guest.scores where game='sky-vanguard' and player_hash=p_hash) then
  return jsonb_build_object('ok',false);
 end if;
 insert into game_rank_guest.sky_livery(player_hash,wing) values(p_hash,p_wing)
 on conflict(player_hash) do update set wing=excluded.wing where sky_livery.wing<>excluded.wing;
 return jsonb_build_object('ok',true);
end;
$$;

create function public.sky_rank_board_v5(p_hash text,p_scope text,p_chapter int,p_stage int,p_offset int,p_limit int)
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
   coalesce(w.pilot=p_hash,false) as is_me,o.wins,coalesce(s.amount,0) as stars,coalesce(l.wing,0) as wing,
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
   left join game_rank_guest.sky_livery l on l.player_hash=w.pilot
 )
 select jsonb_build_object('rows',coalesce((select jsonb_agg(c order by c.rank) from cards c where c.rank in (select pos from shown)),'[]'::jsonb),
   'me',(select to_jsonb(c) from cards c where is_me),'total',(select count(*) from places),
   'nearby',coalesce((select jsonb_agg(c order by c.rank) from cards c where c.rank in (select pos from nearby)),'[]'::jsonb))
$$;

revoke all on function public.sky_set_wing(text,int),public.sky_rank_board_v5(text,text,int,int,int,int) from public,anon,authenticated;
grant execute on function public.sky_set_wing(text,int),public.sky_rank_board_v5(text,text,int,int,int,int) to service_role;
