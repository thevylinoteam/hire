begin;
create table hire_internal.trials(
 owner_id uuid references auth.users on delete cascade,
 market text check(market in ('IN','US')),
 bidder int check(bidder between 1 and 4),
 bid int not null, daily_cap int not null, balance int not null check(balance>=0),
 active boolean not null default true,
 primary key(owner_id,market,bidder));
create table hire_internal.trial_events(
 owner_id uuid,market text,bidder int, visitor int not null check(visitor between 1 and 100),
 cost int not null check(cost>0), happened timestamptz not null default clock_timestamp(),
 foreign key(owner_id,market,bidder) references hire_internal.trials on delete cascade);
create index trial_recent on hire_internal.trial_events(owner_id,market,bidder,happened);
revoke all on hire_internal.trials,hire_internal.trial_events from public,anon,authenticated;
create function hire_internal.trial(region text, op text, slot int, amount int, ceiling_amount int, visitor_no int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 who uuid:=auth.uid(); india boolean:=region='IN';
 minimum int:=case when india then 1000 else 50 end;
 tick int:=case when india then 100 else 1 end;
 funds int:=case when india then 50000 else 2000 end;
 zone_name text:=case when india then 'Asia/Kolkata' else 'America/New_York' end;
 day_start timestamptz;
 result jsonb; price int; msg text:=''; pass int;
begin
 if who is null or region is null or region not in ('IN','US') or op is null or op not in ('view','save','toggle','visit','reset') then raise exception 'Invalid request';end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text||region,42));
 day_start:=date_trunc('day',clock_timestamp() at time zone zone_name) at time zone zone_name;
 if op='reset' then delete from hire_internal.trials where owner_id=who and market=region;msg:='Simulation reset.';end if;
 insert into hire_internal.trials(owner_id,market,bidder,bid,daily_cap,balance)
 select who,region,i,case when india then (array[6000,4800,4000,3200])[i] else (array[400,300,200,150])[i] end,case when india then 10000 else 500 end,funds from generate_series(1,4) i on conflict do nothing;
 if op in ('save','toggle','visit') and (slot is null or slot not between 1 and 4) then raise exception 'Invalid bidder';end if;
 if op='save' then
 if amount is null or ceiling_amount is null or amount<minimum or amount>ceiling_amount or ceiling_amount>funds then raise exception 'Invalid amounts';end if;
 if ceiling_amount<(select coalesce(sum(cost),0) from hire_internal.trial_events where owner_id=who and market=region and bidder=slot and happened>=day_start) then raise exception 'Cap below spend';end if;
 update hire_internal.trials set bid=amount,daily_cap=ceiling_amount where owner_id=who and market=region and bidder=slot;msg:='Campaign saved.';
 elsif op='toggle' then update hire_internal.trials set active=not active where owner_id=who and market=region and bidder=slot;msg:='Campaign updated.';end if;
 for pass in 1..2 loop
 with stats as (
 select t.bidder,t.bid,t.daily_cap,t.balance,t.active,count(e.cost) clicks,coalesce(sum(e.cost) filter(where e.happened>=day_start),0) spent
 from hire_internal.trials t left join hire_internal.trial_events e using(owner_id,market,bidder)
 where t.owner_id=who and t.market=region group by t.owner_id,t.market,t.bidder),
 ranked as (
 select bidder,row_number() over w as pos,least(bid,coalesce(lead(bid) over w +tick,minimum)) as cpc
 from stats where active and balance>=bid and daily_cap-spent>=bid
 window w as (order by bid desc,md5(bidder::text||extract(epoch from day_start)::text),bidder))
 select jsonb_agg(to_jsonb(s)||jsonb_build_object('rank',r.pos,'price',case when r.pos<=3 then r.cpc end) order by s.bidder)
 into result from stats s left join ranked r using(bidder);
 exit when op<>'visit' or pass=2;
 price:=(result->(slot-1)->>'price')::int;
 if visitor_no is null or visitor_no not between 1 and 100 then raise exception 'Invalid visitor';end if;
 if price is null then msg:='No sponsored slot. No charge.';exit;
 elsif price is distinct from amount then msg:='Price changed. Review the new price before trying again.';exit;
 elsif exists(select from hire_internal.trial_events where owner_id=who and market=region and bidder=slot and visitor=visitor_no and happened>clock_timestamp()-interval '24 hours') then msg:='Repeat visit within 24 hours. No charge.';exit;
 end if;
 insert into hire_internal.trial_events(owner_id,market,bidder,visitor,cost) values(who,region,slot,visitor_no,price);
 update hire_internal.trials set balance=balance-price where owner_id=who and market=region and bidder=slot;msg:='Simulated visit recorded.';
 end loop;
 return jsonb_build_object('rows',result,'message',msg);
end $$;
create function public.hire_trial(region text,op text,slot int default null,amount int default null,ceiling_amount int default null,visitor_no int default null)
returns jsonb language sql security invoker set search_path='' as $$ select hire_internal.trial(region,op,slot,amount,ceiling_amount,visitor_no) $$;
revoke all on function hire_internal.trial(text,text,int,int,int,int),public.hire_trial(text,text,int,int,int,int) from public,anon;
grant execute on function hire_internal.trial(text,text,int,int,int,int),public.hire_trial(text,text,int,int,int,int) to authenticated;
commit;