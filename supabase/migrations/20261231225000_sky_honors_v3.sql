-- Keep legacy score endpoints and scoring rules intact. Only a confirmed clear can have an S mark.
create table game_rank_guest.sky_ace(
 game text not null default 'sky-vanguard' check (game='sky-vanguard'),
 mode text not null check(mode ~ '^(solo|duo)-(0[1-9]|[1-9][0-9]|100)$'),
 player_hash text not null,
 primary key(player_hash,mode),
 foreign key(game,mode,player_hash) references game_rank_guest.scores(game,mode,player_hash) on delete cascade
);
alter table game_rank_guest.sky_ace enable row level security;
revoke all on game_rank_guest.sky_ace from public,anon,authenticated;
grant select,insert on game_rank_guest.sky_ace to service_role;
-- A private snapshot is available only to the owner via the guest token. Never include identifiers or replays.
create function public.sky_career_v3(p_hash text)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
  'bests',coalesce((select jsonb_object_agg(mode,score) from game_rank_guest.scores where player_hash=p_hash and game='sky-vanguard'
    and mode ~ '^(fail-)?(solo|duo)-(0[1-9]|[1-9][0-9]|100)$'),'{}'::jsonb),
  'aces',coalesce((select jsonb_agg(mode order by mode) from game_rank_guest.sky_ace where player_hash=p_hash),'[]'::jsonb))
$$;
create or replace function public.sky_rank_board_v3(p_hash text,p_scope text,p_chapter int,p_stage int,p_offset int,p_limit int)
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
 ), places as (
  select row_number() over(order by cleared desc,score desc,since,player_hash) as rank,
   player_hash,nickname,cleared,score,coalesce(player_hash=p_hash,false) as is_me
  from totals
 ), badges as (
  select player_hash, count(distinct split_part(mode,'-',-1)::int)::int as wins
  from game_rank_guest.scores where game='sky-vanguard' and mode ~ '^(solo|duo)-(0[1-9]|[1-9][0-9]|100)$'
  group by player_hash
 ), aces as (
  select player_hash,count(distinct split_part(mode,'-',-1)::int)::int as stars
  from game_rank_guest.sky_ace group by player_hash
 ), ranked as (
  select p.rank,p.nickname,p.cleared,p.score,p.is_me,coalesce(b.wins,0) as wins,coalesce(a.stars,0) as stars
  from places p left join badges b using(player_hash) left join aces a using(player_hash)
 ), mine as (select * from ranked where is_me),
 page as (select * from ranked order by rank offset greatest(p_offset,0) limit greatest(0,least(p_limit,50)))
 select jsonb_build_object('rows',coalesce((select jsonb_agg(page order by rank) from page),'[]'::jsonb),
   'me',(select to_jsonb(mine) from mine),'total',(select count(*) from ranked),
   'nearby',coalesce((select jsonb_agg(r order by r.rank) from ranked r,mine m where abs(r.rank-m.rank)<=2),'[]'::jsonb))
$$;


create function public.sky_rank_sync_v3(p_hash text,p_nickname text,p_items jsonb,p_focus text,p_marks jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb; item record;
begin
 if jsonb_typeof(p_marks) is distinct from 'object' then raise exception 'Invalid grades';end if;
 result:=public.sky_rank_sync_v2(p_hash,p_nickname,p_items,p_focus);
 for item in select key,value from jsonb_each(p_marks)
 loop
  if item.key ~ '^(solo|duo)-(0[1-9]|[1-9][0-9]|100)$'
     and (result->'accepted') ? item.key and item.value in ('[4,4]'::jsonb,'[4,5]'::jsonb) then
   insert into game_rank_guest.sky_ace(player_hash,mode) values(p_hash,item.key) on conflict do nothing;
  end if;
 end loop;
 return result || public.sky_career_v3(p_hash);
end
$$;
revoke all on function public.sky_career_v3(text),public.sky_rank_board_v3(text,text,int,int,int,int),public.sky_rank_sync_v3(text,text,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.sky_career_v3(text),public.sky_rank_board_v3(text,text,int,int,int,int),public.sky_rank_sync_v3(text,text,jsonb,text,jsonb) to service_role;
