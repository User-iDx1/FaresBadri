create table if not exists public.academy_role_permissions (
  role text not null check (role in ('owner','founder','admin','instructor','moderator','editor','viewer')),
  permission text not null check (permission in ('courses.view','courses.create','courses.edit','courses.publish','courses.price','lessons.create','lessons.edit','lessons.publish','content.delete','students.grant','sessions.manage','roles.manage')),
  allowed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key(role, permission)
);
alter table public.academy_role_permissions enable row level security;
drop policy if exists academy_role_permissions_team_read on public.academy_role_permissions;
create policy academy_role_permissions_team_read on public.academy_role_permissions for select to authenticated using (public.current_team_role() is not null);
drop policy if exists academy_role_permissions_owner_write on public.academy_role_permissions;
create policy academy_role_permissions_owner_write on public.academy_role_permissions for all to authenticated using (public.current_team_role() in ('owner','founder')) with check (public.current_team_role() in ('owner','founder'));
grant select, insert, update, delete on public.academy_role_permissions to authenticated;
insert into public.academy_role_permissions(role,permission,allowed)
select r.role,p.permission,(r.role in ('owner','founder','admin') or (r.role='instructor' and p.permission in ('courses.view','courses.edit','lessons.create','lessons.edit','lessons.publish','sessions.manage')) or (r.role='editor' and p.permission in ('courses.view','courses.edit','lessons.create','lessons.edit')) or (r.role='moderator' and p.permission='courses.view') or (r.role='viewer' and p.permission='courses.view'))
from (values ('owner'),('founder'),('admin'),('instructor'),('moderator'),('editor'),('viewer')) r(role)
cross join (values ('courses.view'),('courses.create'),('courses.edit'),('courses.publish'),('courses.price'),('lessons.create'),('lessons.edit'),('lessons.publish'),('content.delete'),('students.grant'),('sessions.manage'),('roles.manage')) p(permission)
on conflict(role,permission) do nothing;
create table if not exists public.academy_live_sessions (
 id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses(id) on delete cascade,
 title_ar text not null check (char_length(trim(title_ar)) between 2 and 180), title_en text not null check (char_length(trim(title_en)) between 2 and 180),
 description_ar text not null default '', description_en text not null default '', starts_at timestamptz not null,
 duration_minutes integer not null default 60 check (duration_minutes between 10 and 480),
 meeting_url text not null check (meeting_url ~ '^https://meet[.]google[.]com/'),
 status text not null default 'scheduled' check (status in ('draft','scheduled','live','completed','cancelled')),
 instructor_email text, created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists academy_live_sessions_course_date_idx on public.academy_live_sessions(course_id,starts_at);
alter table public.academy_live_sessions enable row level security;
drop policy if exists academy_live_sessions_team_all on public.academy_live_sessions;
create policy academy_live_sessions_team_all on public.academy_live_sessions for all to authenticated using (public.current_team_role() is not null) with check (public.current_team_role() is not null);
drop policy if exists academy_live_sessions_student_read on public.academy_live_sessions;
create policy academy_live_sessions_student_read on public.academy_live_sessions for select to authenticated using (
 (status in ('scheduled','live') and exists (select 1 from public.course_enrollments e where e.course_id=academy_live_sessions.course_id and e.user_id=auth.uid() and e.status in ('active','completed')))
 or (status in ('scheduled','live') and exists (select 1 from public.course_entitlements ce where ce.course_id=academy_live_sessions.course_id and ce.user_id=auth.uid() and ce.active=true and ce.starts_at<=now() and (ce.expires_at is null or ce.expires_at>now())))
);
grant select, insert, update, delete on public.academy_live_sessions to authenticated;
