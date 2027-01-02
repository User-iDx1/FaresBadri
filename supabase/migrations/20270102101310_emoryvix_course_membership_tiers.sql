alter table public.courses
  add column if not exists required_plan text not null default 'pro'
  check (required_plan in ('free','pro','elite'));
update public.courses set required_plan='pro' where required_plan is null;
create index if not exists courses_required_plan_idx on public.courses(required_plan,status,access_type);
