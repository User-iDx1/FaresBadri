-- Creator Academy core schema. Applied to Supabase project cctfavuavrbhgmlgtahg.
create extension if not exists pgcrypto;

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+([a-z0-9-]*[a-z0-9]+)?$' and length(slug) <= 120),
  title_ar text not null, title_en text not null,
  subtitle_ar text not null default '', subtitle_en text not null default '',
  description_ar text not null default '', description_en text not null default '',
  outcomes_ar jsonb not null default '[]'::jsonb, outcomes_en jsonb not null default '[]'::jsonb,
  category text not null default 'general',
  level text not null default 'all' check (level in ('beginner','intermediate','advanced','all')),
  access_type text not null default 'free' check (access_type in ('free','one_time','subscription')),
  price_minor integer not null default 0 check (price_minor >= 0),
  currency text not null default 'JOD' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  cover_image_url text not null default '',
  estimated_minutes integer not null default 0 check (estimated_minutes >= 0),
  instructor_email text, published_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.course_sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title_ar text not null, title_en text not null,
  description_ar text not null default '', description_en text not null default '',
  sort_order integer not null default 0, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), unique(course_id,sort_order)
);
create table if not exists public.course_lessons (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.course_sections(id) on delete cascade,
  title_ar text not null, title_en text not null,
  summary_ar text not null default '', summary_en text not null default '',
  lesson_type text not null default 'video' check (lesson_type in ('video','text','resource','quiz','assignment')),
  content jsonb not null default '{}'::jsonb, is_preview boolean not null default false,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  sort_order integer not null default 0, status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(section_id,sort_order)
);
create table if not exists public.course_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  source text not null check (source in ('manual','purchase','subscription','promotion')),
  source_ref text, active boolean not null default true, starts_at timestamptz not null default now(),
  expires_at timestamptz, granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (expires_at is null or expires_at > starts_at)
);
create index if not exists course_entitlements_user_course_idx on public.course_entitlements(user_id,course_id,active);
create table if not exists public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active','completed','revoked')),
  enrolled_at timestamptz not null default now(), completed_at timestamptz,
  unique(user_id,course_id)
);
create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.course_lessons(id) on delete cascade,
  completed boolean not null default false,
  last_position_seconds integer not null default 0 check (last_position_seconds >= 0),
  completed_at timestamptz, updated_at timestamptz not null default now(),
  unique(user_id,lesson_id)
);
create index if not exists lesson_progress_user_idx on public.lesson_progress(user_id,updated_at desc);
create table if not exists public.platform_audit_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_email text not null default '', action text not null, resource_type text not null,
  resource_id text, details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index if not exists platform_audit_log_created_idx on public.platform_audit_log(created_at desc);

alter table public.courses enable row level security;
alter table public.course_sections enable row level security;
alter table public.course_lessons enable row level security;
alter table public.course_entitlements enable row level security;
alter table public.course_enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.platform_audit_log enable row level security;
grant select on public.courses,public.course_sections,public.course_lessons to anon,authenticated;
grant select on public.course_entitlements,public.course_enrollments,public.lesson_progress,public.platform_audit_log to authenticated;
grant insert,update on public.lesson_progress to authenticated;

create policy courses_public_read on public.courses for select to anon using(status='published');
create policy courses_authenticated_read on public.courses for select to authenticated
using(status='published' or (select public.current_team_role()) in ('owner','founder','admin','editor'));
create policy courses_staff_manage on public.courses for all to authenticated
using((select public.current_team_role()) in ('owner','founder','admin','editor'))
with check((select public.current_team_role()) in ('owner','founder','admin','editor'));

create policy sections_public_read on public.course_sections for select to anon
using(exists(select 1 from public.courses c where c.id=course_id and c.status='published'));
create policy sections_authenticated_read on public.course_sections for select to authenticated
using(exists(select 1 from public.courses c where c.id=course_id and
(c.status='published' or (select public.current_team_role()) in ('owner','founder','admin','editor'))));
create policy sections_staff_manage on public.course_sections for all to authenticated
using((select public.current_team_role()) in ('owner','founder','admin','editor'))
with check((select public.current_team_role()) in ('owner','founder','admin','editor'));

create policy lessons_public_preview_read on public.course_lessons for select to anon
using(status='published' and is_preview=true and exists(
select 1 from public.course_sections s join public.courses c on c.id=s.course_id
where s.id=section_id and c.status='published'));
create policy lessons_authenticated_read on public.course_lessons for select to authenticated
using((select public.current_team_role()) in ('owner','founder','admin','editor') or
(status='published' and exists(
select 1 from public.course_sections s join public.courses c on c.id=s.course_id
where s.id=section_id and c.status='published' and
(is_preview=true or exists(select 1 from public.course_entitlements e where e.user_id=auth.uid()
and e.course_id=c.id and e.active=true and e.starts_at<=now() and (e.expires_at is null or e.expires_at>now()))))));
create policy lessons_staff_manage on public.course_lessons for all to authenticated
using((select public.current_team_role()) in ('owner','founder','admin','editor'))
with check((select public.current_team_role()) in ('owner','founder','admin','editor'));

create policy entitlements_owner_or_staff_read on public.course_entitlements for select to authenticated
using(user_id=auth.uid() or (select public.current_team_role()) in ('owner','founder','admin','finance'));
create policy enrollments_owner_or_staff_read on public.course_enrollments for select to authenticated
using(user_id=auth.uid() or (select public.current_team_role()) in ('owner','founder','admin','instructor','support'));
create policy progress_owner_read on public.lesson_progress for select to authenticated
using(user_id=auth.uid() or (select public.current_team_role()) in ('owner','founder','admin','instructor','support'));
create policy progress_owner_insert on public.lesson_progress for insert to authenticated
with check(user_id=auth.uid() and exists(
select 1 from public.course_lessons l join public.course_sections s on s.id=l.section_id
join public.course_entitlements e on e.course_id=s.course_id
where l.id=lesson_id and e.user_id=auth.uid() and e.active=true and e.starts_at<=now()
and (e.expires_at is null or e.expires_at>now())));
create policy progress_owner_update on public.lesson_progress for update to authenticated
using(user_id=auth.uid()) with check(user_id=auth.uid() and exists(
select 1 from public.course_lessons l join public.course_sections s on s.id=l.section_id
join public.course_entitlements e on e.course_id=s.course_id
where l.id=lesson_id and e.user_id=auth.uid() and e.active=true and e.starts_at<=now()
and (e.expires_at is null or e.expires_at>now())));
create policy audit_staff_read on public.platform_audit_log for select to authenticated
using((select public.current_team_role()) in ('owner','founder','admin'));
