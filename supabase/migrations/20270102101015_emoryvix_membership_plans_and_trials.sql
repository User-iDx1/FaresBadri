create table if not exists public.membership_plans (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) between 2 and 80),
  tagline text not null default '',
  price_minor integer null check (price_minor is null or price_minor >= 0),
  currency text not null default 'JOD' check (currency = 'JOD'),
  billing_interval text not null default 'month' check (billing_interval in ('none','month','year')),
  trial_days integer not null default 0 check (trial_days between 0 and 30),
  features jsonb not null default '[]'::jsonb check (jsonb_typeof(features) = 'array'),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists public.membership_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.membership_plans(id),
  status text not null check (status in ('trialing','active','pending','cancelled','expired')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  provider text not null default 'manual' check (provider in ('manual','paypal')),
  provider_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists membership_subscriptions_user_status_idx
  on public.membership_subscriptions(user_id,status,ends_at desc);
create unique index if not exists membership_subscriptions_provider_id_idx
  on public.membership_subscriptions(provider,provider_subscription_id)
  where provider_subscription_id is not null;
create table if not exists public.membership_trial_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.membership_plans(id),
  subscription_id uuid references public.membership_subscriptions(id) on delete set null,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique(user_id,plan_id)
);
create index if not exists membership_trial_claims_user_idx
  on public.membership_trial_claims(user_id,ends_at desc);
alter table public.membership_plans enable row level security;
alter table public.membership_subscriptions enable row level security;
alter table public.membership_trial_claims enable row level security;
drop policy if exists membership_plans_public_read on public.membership_plans;
create policy membership_plans_public_read on public.membership_plans
  for select to anon, authenticated using (is_active = true or (select public.is_site_admin()));
drop policy if exists membership_plans_admin_manage on public.membership_plans;
create policy membership_plans_admin_manage on public.membership_plans
  for all to authenticated using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));
drop policy if exists membership_subscriptions_owner_read on public.membership_subscriptions;
create policy membership_subscriptions_owner_read on public.membership_subscriptions
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_site_admin()));
drop policy if exists membership_trial_claims_owner_read on public.membership_trial_claims;
create policy membership_trial_claims_owner_read on public.membership_trial_claims
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_site_admin()));
revoke all on public.membership_plans from anon, authenticated;
grant select on public.membership_plans to anon, authenticated;
grant insert, update, delete on public.membership_plans to authenticated;
revoke all on public.membership_subscriptions from anon, authenticated;
grant select on public.membership_subscriptions to authenticated;
revoke all on public.membership_trial_claims from anon, authenticated;
grant select on public.membership_trial_claims to authenticated;
insert into public.membership_plans(id,name,tagline,price_minor,currency,billing_interval,trial_days,features,is_active,sort_order)
values
('free','Explorer','Start learning and connecting.',0,'JOD','none',0,
 '["Public community channels","Free lessons and resources","Member profile and basic progress","Community challenges"]'::jsonb,true,1),
('pro','Builder','Build skills with structured learning.',null,'JOD','month',7,
 '["Everything in Explorer","Full Pro course library","Private Pro channels","Projects and assignments","Learning progress and completion certificates"]'::jsonb,true,2),
('elite','Inner Circle','Advanced learning and closer collaboration.',null,'JOD','month',0,
 '["Everything in Builder","Private Elite channels","Live workshops and sessions","Priority support","Advanced projects and collaboration opportunities"]'::jsonb,true,3)
on conflict(id) do update set
 name=excluded.name,tagline=excluded.tagline,currency=excluded.currency,
 billing_interval=excluded.billing_interval,trial_days=excluded.trial_days,
 features=excluded.features,is_active=true,sort_order=excluded.sort_order,updated_at=now();
