-- Run in memory only. All tests roll back.
begin;
do $test$
declare a text:=repeat('b',64); b text:=repeat('c',64); c text:=repeat('a',64); r jsonb; prev jsonb; old_start timestamptz;
begin
 assert not has_function_privilege('anon','public.sky_rank_board_v4(text,text,int,int,int,int)','execute');
 assert not has_table_privilege('authenticated','game_rank_guest.sky_peak','SELECT');
 assert not has_function_privilege('authenticated','game_rank_guest.sky_note_v4()','execute');
 assert public.sky_rank_board_v4(null,'all',0,0,0,50)->'rows'='[]'::jsonb;
 perform public.sky_rank_sync_v3(a,'同名','{"solo-01":12345,"duo-01":9999}',null,'{"solo-01":[4,5]}');
 update game_rank_guest.sky_reign set began=clock_timestamp()-interval '49 hours' returning began into old_start;
 perform public.sky_rank_sync_v2(b,'同名','{"solo-01":11000,"fail-solo-02":120}',null);
 r:=public.sky_rank_board_v4(a,'all',0,0,0,50);
 assert (r#>>'{me,card,held}')::int>=176399 and (r#>>'{me,card,lead,points}')::int=1225;
 assert (r#>>'{me,card,crowns}')::int=1 and (r#>>'{me,stars}')::int=1;
 assert (r#>>'{me,card,best,mode}')='solo-01' and (r#>>'{me,card,best,pilots}')::int=2;
 assert r#>>'{rows,1,card,hunt}' is null;
 assert (public.sky_rank_board_v4(b,'all',0,0,0,50)#>>'{me,card,hunt,need}')::int=1346;
 perform public.sky_rank_sync_v3(b,'同名','{"duo-02":34000}',null,'{}');
 assert (select began>old_start from game_rank_guest.sky_reign);
 r:=public.sky_rank_board_v4(a,'solo',0,1,0,50);
 assert (r#>>'{me,rank}')::int=1 and (r#>>'{me,card,rank}')::int=2 and (r#>>'{me,card,peak}')::int=1;
 assert r#>>'{me,card,held}' is null;
 perform public.sky_rank_sync_v3(c,'甲','{"fail-solo-02":31000}',null,'{}');
 r:=public.sky_rank_board_v4(c,'all',0,0,1,1);
 assert jsonb_array_length(r->'rows')=1 and jsonb_array_length(r->'nearby')=3 and (r#>>'{me,wins}')::int=0;
 assert (r#>>'{me,card,best}') is null and (r#>>'{me,card,crowns}')::int=0;
 assert r::text not like '%player_hash%' and strpos(r::text,a)=0 and strpos(r::text,b)=0;
 prev:=public.sky_rank_board_v3(c,'all',0,0,1,1);
 assert prev->'me'=(r->'me')-'card';
 assert prev->'rows'->0=((r->'rows'->0)-'card');
 perform public.sky_rank_sync_v3(a,'同名','{"solo-03":11000,"duo-05":19000}',null,'{}');
 r:=public.sky_rank_board_v4(a,'all',1,0,0,50);
 assert (r#>>'{me,card,held}')::int<60 and (r#>>'{me,card,lead,wins}')::int=1;
 assert (r#>>'{me,card,crowns}')::int=3;
 assert (public.sky_rank_board_v4(b,'all',0,0,0,50)#>>'{me,card,peak}')::int=1;
end;
$test$;
rollback;
