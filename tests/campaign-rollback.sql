begin;
do $$ declare u uuid; x uuid; a jsonb; begin
for n in 1..4 loop
u:=gen_random_uuid();
insert into auth.users(id,email)values(u,u::text||'@example.invalid');
insert into public.hire_applications(user_id,business_email,profile,status,publish_ok) values(u,u::text||'@example.invalid',array['Demo','Agency',u::text||'@example.invalid','India','SEO','India','INR','https://example.test/a','https://example.test/b','Demo'],'approved',true) returning listing into x;
perform set_config('request.jwt.claims',json_build_object('sub',u)::text,true);
a:=public.hire_promo('IN','save',null,n*1000,5000);
end loop;
if a->>'price' is distinct from '3100' then raise exception 'price %',a;end if;
perform set_config('request.jwt.claims','{}',true);
a:=public.hire_promo('IN','list');
if jsonb_array_length(a)<>3 or a->0 ? 'bid' then raise exception 'public';end if;
perform set_config('request.jwt.claims',json_build_object('sub',(select id from hire_internal.reviewers),'email','contact@vylino.com')::text,true);
if public.hire_promo('IN','test',x)<>'true'::jsonb then raise exception 'visit';end if;
perform set_config('request.jwt.claims',json_build_object('sub',u)::text,true);
a:=public.hire_promo('IN','view');
if a->>'balance'<>'46900' or a->>'rank' is not null then raise exception 'budget';end if;
perform public.hire_promo('IN','save',null,4000,10000);
perform set_config('request.jwt.claims',json_build_object('sub',(select id from hire_internal.reviewers),'email','contact@vylino.com')::text,true);
if public.hire_promo('IN','test',x)<>'false'::jsonb then raise exception 'repeat';end if;
update public.hire_applications set publish_ok=false where listing=x;
if exists(select from hire_internal.ranks('IN') where provider=x) then raise exception 'privacy';end if;
end $$;set local role anon;select public.hire_promo('US','list');rollback;select 'passed' as tests;