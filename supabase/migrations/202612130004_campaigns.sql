begin;
create table hire_internal.promos(
 lid uuid references public.hire_applications(listing) on delete cascade,
 region text check(region in ('IN','US')),bid integer not null,cap integer not null,active boolean not null,
 balance integer not null check(balance>=0),primary key(lid,region));
create table hire_internal.promo_visits(lid uuid,region text,visitor uuid not null,charged integer not null check(charged>0),at_time timestamptz default clock_timestamp(),foreign key(lid,region) references hire_internal.promos on delete cascade);
create index promo_stats on hire_internal.promo_visits(lid,region,at_time);
alter table hire_internal.promos enable row level security;
alter table hire_internal.promo_visits enable row level security;
revoke all on hire_internal.promos,hire_internal.promo_visits from public,anon,authenticated;
create function hire_internal.ranks(m text) returns table(provider uuid, service text,slot bigint,cost int)
language sql stable set search_path='' as $$
with r as (
select p.lid,d.details[4] category,p.bid,row_number() over w pos,lead(p.bid) over w underbid
from hire_internal.promos p join public.hire_directory d on d.listing=p.lid
where p.active and p.region=m and p.balance>=p.bid and p.cap>=p.bid+(select coalesce(sum(v.charged),0) from hire_internal.promo_visits v where v.lid=p.lid and v.region=m and v.at_time>=date_trunc('day',now(),case when m='IN' then 'Asia/Kolkata' else 'America/New_York' end))
window w as(partition by d.details[4] order by p.bid desc,md5(p.lid::text||(now() at time zone 'UTC')::date::text)))
select lid,category,pos,least(bid,coalesce(underbid+case when m='IN' then 100 else 1 end,case when m='IN' then 1000 else 50 end)) from r where pos<=3
$$;
create function hire_internal.promote(m text,op text,target uuid,b int,c int) returns jsonb language plpgsql security definer set search_path='' as $$
declare mine uuid; funds int:=case when m='IN' then 50000 else 2000 end; price int; startday timestamptz; result jsonb;
begin
 if m is null or m not in ('IN','US') then raise exception 'Market';end if;
 if op='list' then
 return coalesce((select jsonb_agg(jsonb_build_object('listing',provider,'service',service,'slot',slot) order by slot) from hire_internal.ranks(m)),'[]'::jsonb);
 end if;
 if auth.uid() is null then raise exception 'Sign in';end if;
 select listing into mine from public.hire_applications where user_id=auth.uid();
 startday:=date_trunc('day',now(),case when m='IN' then 'Asia/Kolkata' else 'America/New_York' end);
 if op in ('save','pause','test') then perform pg_advisory_xact_lock(hashtextextended('hire-ads-'||m,31)); end if;
 if op='test' then
 if not hire_internal.reviewer() or mine=target then raise exception 'Reviewers only';end if;
 select cost into price from hire_internal.ranks(m) where provider=target;
 if price is null or exists(select from hire_internal.promo_visits where lid=target and region=m and visitor=auth.uid() and at_time>now()-interval '24 hours') then return 'false'::jsonb;end if;
 update hire_internal.promos set balance=balance-price where lid=target and region=m;
 insert into hire_internal.promo_visits(lid,region,visitor,charged) values(target,m,auth.uid(),price);
 return 'true'::jsonb;
 elsif op='save' then
 if not exists(select from public.hire_directory where listing=mine and details[5] in ('India and international',case when m='IN' then 'India' else 'International' end)) then raise exception 'Listing unavailable';end if;
 if b is null or c is null or b<(case when m='IN' then 1000 else 50 end) or c>funds or c<b or c<(select coalesce(sum(charged),0) from hire_internal.promo_visits where lid=mine and region=m and at_time>=startday) then raise exception 'Budget';end if;
 insert into hire_internal.promos values(mine,m,b,c,true,funds) on conflict(lid,region) do update set bid=b,cap=c,active=true;
 elsif op='pause' then update hire_internal.promos set active=false where lid=mine and region=m;
 elsif op is distinct from 'view' then raise exception 'Unknown operation';end if;
 select jsonb_build_object('bid',p.bid,'cap',p.cap,'active',p.active,'balance',p.balance,'rank',r.slot,'price',r.cost,
 'spent',coalesce((select sum(charged) from hire_internal.promo_visits where lid=mine and region=m and at_time>=startday),0),
 'events',coalesce((select jsonb_agg(jsonb_build_object('at',at_time,'cost',charged) order by at_time desc) from hire_internal.promo_visits where lid=mine and region=m),'[]'::jsonb))
 into result from hire_internal.promos p left join hire_internal.ranks(m) r on r.provider=p.lid where p.lid=mine and p.region=m;
 return coalesce(result,jsonb_build_object('balance',funds,'active',false,'spent',0,'events','[]'::jsonb));
end $$;
create function public.hire_promo(m text,op text,target uuid default null,b int default null,c int default null)
returns jsonb language sql security invoker set search_path='' as $$ select hire_internal.promote(m,op,target,b,c) $$;
revoke execute on function hire_internal.ranks(text),hire_internal.promote(text,text,uuid,int,int),public.hire_promo(text,text,uuid,int,int) from public,anon,authenticated;
grant usage on schema hire_internal to anon;
grant execute on function hire_internal.promote(text,text,uuid,int,int),public.hire_promo(text,text,uuid,int,int) to anon,authenticated;
commit;