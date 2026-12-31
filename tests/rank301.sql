-- Transaction-only regression checks, use after the migration on a disposable instance.
begin;
do $test$
declare
 a text:=repeat('a',64); b text:=repeat('b',64); c text:=repeat('c',64);
 x jsonb; page jsonb;
begin
 assert (select count(*)=400 from game_rank_guest.boards where game='sky-vanguard' and max_score>=100000);
 assert not has_function_privilege('anon','public.sky_rank_sync_v2(text,text,jsonb,text)','execute');
 assert has_function_privilege('service_role','public.sky_rank_board_v2(text,text,int,int,int,int)','execute');
 assert public.game_rank_guest_submit('sky-vanguard','duo-01',b,'乙',21620);
 x:=public.sky_rank_sync_v2(a,'甲','{"fail-solo-01":31000}', 'fail-solo-01');
 assert (x#>>'{me,cleared}')::int=0 and (x#>>'{me,rank}')::int=2 and (x#>>'{me,score}')::int=31000;
 assert public.sky_rank_board_v2(a,'solo',0,1,0,50)->'me'='null'::jsonb;
 x:=public.sky_rank_sync_v2(a,'甲','{"solo-01":11150}', 'solo-01');
 assert (x#>>'{me,score}')::int=11150 and (x#>>'{me,cleared}')::int=1;
 x:=public.sky_rank_sync_v2(a,'甲','{"duo-01":23500}', 'duo-01');
 assert (x#>>'{me,rank}')::int=1 and (x->>'beforeRank')::int=2 and (x#>>'{me,score}')::int=23500;
 assert (x#>>'{me,cleared}')::int=1 and jsonb_array_length(x->'nearby')=2;
 x:=public.sky_rank_sync_v2(a,'甲','{"duo-01":21000,"solo-01":11150,"fail-duo-02":900,"solo-100":200000,"solo-51":150001,"solo-00":1,"solo-35":-1}',null);
 assert jsonb_array_length(x->'accepted')=4 and jsonb_array_length(x->'improved')=2 and jsonb_array_length(x->'blocked')=3;
 page:=public.sky_rank_board_v2(a,'all',0,0,0,50);
 assert (page#>>'{me,score}')::int=224400 and (page#>>'{me,cleared}')::int=2;
 assert (public.sky_rank_board_v2(a,'solo',1,0,0,50)#>>'{me,score}')::int=11150;
 assert (public.sky_rank_board_v2(a,'duo',1,0,0,50)#>>'{me,score}')::int=24400;
 assert (public.sky_rank_board_v2(a,'solo',10,0,0,50)#>>'{me,score}')::int=200000;
 assert (public.sky_rank_board_v2(a,'duo',0,1,0,50)#>>'{me,score}')::int=23500;
 x:=public.sky_rank_sync_v2(c,'丙','{"fail-solo-10":0}', 'fail-solo-10');
 assert (x#>>'{me,score}')::int=0 and (x#>>'{me,cleared}')::int=0;
 x:=public.sky_rank_sync_v2(a,'甲','{"solo-01":22222}', 'solo-01');
 assert jsonb_array_length(x->'accepted')=0;
 update game_rank_guest.scores set last_submit=now()-interval '5 seconds' where game='sky-vanguard' and mode='solo-01' and player_hash=a;
 x:=public.sky_rank_sync_v2(a,'甲','{"solo-01":22222}', 'solo-01');
 assert (x->>'oldBest')::int=11150 and (x#>>'{me,score}')::int=224400;
 insert into game_rank_guest.scores(game,mode,nickname,player_hash,score)
 select 'sky-vanguard','solo-99','测试',lpad(i::text,64,'0'),1000-i from generate_series(1,73) i;
 page:=public.sky_rank_board_v2(lpad('55',64,'0'),'solo',0,99,0,50);
 assert (page#>>'{me,rank}')::int=55 and jsonb_array_length(page->'nearby')=5 and jsonb_array_length(page->'rows')=50;
 assert (page#>>'{nearby,1,rank}')::int=54 and (page#>>'{nearby,3,rank}')::int=56;
 assert jsonb_array_length(public.sky_rank_board_v2(null,'solo',0,99,50,50)->'rows')=23;
 assert page::text not like '%player_hash%' and page::text not like '%achieved_at%';
end;
$test$;
rollback;
