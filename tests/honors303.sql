-- Disposable database only. Includes previous campaign scores, a lower-scoring S and duplicated clears.
begin;
do $verify$
declare p text:=repeat('1',64); c text:=repeat('2',64); r jsonb; i int; k text; m jsonb; h jsonb;
begin
 assert not has_function_privilege('authenticated','public.sky_career_v3(text)','execute');
 assert not has_function_privilege('anon','public.sky_rank_sync_v3(text,text,jsonb,text,jsonb)','execute');
 r:=public.sky_rank_sync_v2(p,'甲','{"solo-01":21620,"fail-solo-02":33000}',null);
 assert (public.sky_rank_board_v3(p,'all',0,0,0,50)#>>'{me,wins}')::int=1;
 r:=public.sky_rank_sync_v3(p,'甲','{"solo-01":12345,"fail-solo-02":33000,"solo-02":120000,"duo-03":22000}',null,
  '{"solo-01":[4,4],"fail-solo-02":[4,5],"solo-02":[4,5],"duo-03":[3,5],"solo-05":[4,5]}');
 assert jsonb_array_length(r->'aces')=1 and r#>>'{aces,0}'='solo-01' and (r#>>'{bests,solo-01}')::int=21620;
 assert public.sky_career_v3(c)='{"aces":[],"bests":{}}'::jsonb;
 r:=public.sky_rank_sync_v3(p,'甲','{"duo-01":13678}',null,'{"duo-01":[4,5]}');
 r:=public.sky_rank_board_v3(p,'duo',0,1,0,50);
 assert (r#>>'{me,stars}')::int=1 and (r#>>'{me,wins}')::int=2 and (r#>>'{me,cleared}')::int=1;
 for i in 1..100 loop
  k:='solo-'||case when i<10 then '0' else '' end||i;
  m:=jsonb_build_object(k,12000);h:=jsonb_build_object(k,jsonb_build_array(4,5));
  r:=public.sky_rank_sync_v3(c,'乙',m,k,h);
  if i in (9,10,29,30,49,50,79,80,99,100) then
   r:=public.sky_rank_board_v3(c,'all',0,0,0,50);
   assert (r#>>'{me,wins}')::int=i and (r#>>'{me,stars}')::int=i;
  end if;
 end loop;
 assert (public.sky_rank_board_v3(c,'all',10,0,0,50)#>>'{me,cleared}')::int=10;
 assert (public.sky_rank_board_v3(c,'solo',0,100,0,50)#>>'{me,stars}')::int=100;
 assert (public.sky_rank_board_v3(c,'all',0,0,0,50)->'rows')::text not like '%player_hash%';
 assert (public.sky_rank_board_v2(c,'all',0,0,0,50)#>>'{me,score}')::int=1200000;
end;
$verify$;
rollback;
