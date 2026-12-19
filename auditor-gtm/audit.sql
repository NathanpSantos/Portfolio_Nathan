begin;
create table public.gtm_audits (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 label text not null check (length(trim(label)) between 1 and 64),
 score smallint not null check(score between 0 and 100),
 tags integer not null check(tags>=0),
 alerts smallint not null check(alerts>=0),
 priorities text[] not null check(cardinality(priorities)<=3 and octet_length(priorities::text)<=1800)
);
create index gtm_owner_date on public.gtm_audits(owner_id,created_at desc);
alter table public.gtm_audits enable row level security;
revoke all on public.gtm_audits from public,anon,authenticated;
grant select,delete on public.gtm_audits to authenticated;
grant insert(label,score,tags,alerts,priorities) on public.gtm_audits to authenticated;
create policy own_read on public.gtm_audits for select to authenticated using (owner_id=(select auth.uid()));
create policy own_save on public.gtm_audits for insert to authenticated with check (owner_id=(select auth.uid()));
create policy own_delete on public.gtm_audits for delete to authenticated using (owner_id=(select auth.uid()));
commit;
