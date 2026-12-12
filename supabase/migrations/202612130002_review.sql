begin;
create schema hire_internal;
revoke all on schema hire_internal from public,anon,authenticated;
grant usage on schema hire_internal to authenticated;
create table hire_internal.reviewers(id uuid primary key references auth.users on delete cascade);
insert into hire_internal.reviewers select id from auth.users where email='contact@vylino.com' and email_confirmed_at is not null;
create table hire_internal.history(actor uuid, listing uuid, action text, reason text, recorded_at timestamptz default now());
revoke all on all tables in schema hire_internal from public,anon,authenticated;
alter table public.hire_applications add column listing uuid unique not null default gen_random_uuid(), add column publish_ok boolean not null default false, add column review_note text;
create table public.hire_directory(listing uuid primary key references public.hire_applications(listing) on delete cascade, details text[] not null);
alter table public.hire_directory enable row level security;
revoke all on public.hire_directory from public,anon,authenticated;
grant select on public.hire_directory to anon,authenticated;
create policy directory_read on public.hire_directory for select to anon,authenticated using(true);
create function hire_internal.sync_listing() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from public.hire_directory where listing=new.listing;
 if new.status='approved' and new.publish_ok then
 insert into public.hire_directory values(new.listing,array[new.profile[1],new.profile[2]]||new.profile[4:10]);
 end if;
 return new;
end $$;
create trigger sync_directory after insert or update on public.hire_applications for each row execute function hire_internal.sync_listing();
create function hire_internal.reviewer() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from hire_internal.reviewers r join auth.users u on u.id=r.id where r.id=auth.uid() and u.email='contact@vylino.com' and u.email_confirmed_at is not null and auth.jwt()->>'email'=u.email)
$$;
create policy reviewer_read on public.hire_applications for select to authenticated using((select hire_internal.reviewer()));
create function hire_internal.act(target uuid,choice text,expected text,note text) returns boolean language plpgsql security definer set search_path='' as $$
declare rowdata public.hire_applications;
begin
 select * into rowdata from public.hire_applications where listing=target for update;
 if not found then raise exception 'Unavailable'; end if;
 if choice in ('opt_in','opt_out') and rowdata.user_id=auth.uid() then
 update public.hire_applications set publish_ok=(choice='opt_in') where listing=target;
 elsif hire_internal.reviewer() and rowdata.user_id<>auth.uid() and expected=rowdata.status and choice<>expected and choice in ('approved','declined','changes_requested') and length(trim(note)) between 3 and 300 then
 update public.hire_applications set status=choice,review_note=trim(note) where listing=target;
 else raise exception 'Unavailable'; end if;
 insert into hire_internal.history(actor,listing,action,reason) values(auth.uid(),target,choice,left(note,300));
 return true;
end $$;
revoke all on all functions in schema hire_internal from public,anon,authenticated;
grant execute on function hire_internal.reviewer(),hire_internal.act(uuid,text,text,text) to authenticated;
create function public.hire_reviewer() returns boolean language sql security invoker set search_path='' as $$ select hire_internal.reviewer() $$;
create function public.hire_action(target uuid,choice text,expected text,note text) returns boolean language sql security invoker set search_path='' as $$ select hire_internal.act(target,choice,expected,note) $$;
revoke all on function public.hire_reviewer(),public.hire_action(uuid,text,text,text) from public,anon;
grant execute on function public.hire_reviewer(),public.hire_action(uuid,text,text,text) to authenticated;
commit;