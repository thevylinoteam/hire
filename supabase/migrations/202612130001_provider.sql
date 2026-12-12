begin;
create table public.hire_applications (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 business_email text not null default (auth.jwt()->>'email'),
 profile text[] not null,
 consent_version text not null default 'portfolio-contact-v1',
 submitted_at timestamptz not null default now(),
 status text not null default 'pending' check(status in ('pending','approved','declined','changes_requested')),
 check(array_ndims(profile)=1 and array_lower(profile,1)=1 and cardinality(profile)=10),
 check(array_position(profile,null) is null and octet_length(profile::text)<=5000),
 check(profile[2] in ('Independent professional','Studio','Agency')),
 check(lower(profile[3])=lower(business_email)),
 check(profile[5] in ('WordPress','Shopify','Custom development','SEO','Digital marketing')),
 check(profile[6] in ('India','International','India and international')),
 check(profile[8] ~ '^https://[^/[:space:]@]+\.[^/[:space:]@]+(/[^[:space:]]*)?$' and
       profile[9] ~ '^https://[^/[:space:]@]+\.[^/[:space:]@]+(/[^[:space:]]*)?$' and
       rtrim(profile[8],'/')<>rtrim(profile[9],'/'))
);
alter table public.hire_applications enable row level security;
revoke all on public.hire_applications from public, anon, authenticated;
grant select,insert(profile) on public.hire_applications to authenticated;
create policy read_own on public.hire_applications for select to authenticated
 using(user_id=(select auth.uid()));
create policy submit_own on public.hire_applications for insert to authenticated
 with check(user_id=(select auth.uid()) and business_email=(select auth.jwt()->>'email')
 and not coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false)
 and status='pending' and not (''=any(profile)));
commit;
