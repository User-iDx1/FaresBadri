-- Integrated community + free self-enrollment and lesson progress access.
create table if not exists public.community_channels (
 id uuid primary key default gen_random_uuid(), slug text not null unique,
 name_ar text not null, name_en text not null,
 description_ar text not null default '', description_en text not null default '',
 visibility text not null default 'members' check (visibility in ('members','public')),
 sort_order integer not null default 0, active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.community_posts (
 id uuid primary key default gen_random_uuid(),
 channel_id uuid not null references public.community_channels(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (length(trim(body)) between 1 and 3000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create index if not exists community_posts_channel_created_idx on public.community_posts(channel_id,created_at desc);
create table if not exists public.community_comments (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.community_posts(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (length(trim(body)) between 1 and 1500),
 created_at timestamptz not null default now(), deleted_at timestamptz
);
create index if not exists community_comments_post_created_idx on public.community_comments(post_id,created_at);
alter table public.community_channels enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
grant select on public.community_channels to authenticated;
grant select,insert,update,delete on public.community_posts,public.community_comments to authenticated;
create policy community_channels_members_read on public.community_channels for select to authenticated using(active=true);
create policy community_channels_staff_manage on public.community_channels for all to authenticated
using((select public.current_team_role()) in ('owner','founder','admin','moderator'))
with check((select public.current_team_role()) in ('owner','founder','admin','moderator'));
create policy community_posts_member_read on public.community_posts for select to authenticated using(deleted_at is null);
create policy community_posts_owner_insert on public.community_posts for insert to authenticated
with check(user_id=(select auth.uid()) and exists(select 1 from public.community_channels c where c.id=channel_id and c.active=true));
create policy community_posts_owner_update on public.community_posts for update to authenticated
using(user_id=(select auth.uid()) or (select public.current_team_role()) in ('owner','founder','admin','moderator'))
with check(user_id=(select auth.uid()) or (select public.current_team_role()) in ('owner','founder','admin','moderator'));
create policy community_posts_owner_delete on public.community_posts for delete to authenticated
using(user_id=(select auth.uid()) or (select public.current_team_role()) in ('owner','founder','admin','moderator'));
create policy community_comments_member_read on public.community_comments for select to authenticated using(deleted_at is null and exists(select 1 from public.community_posts p where p.id=post_id and p.deleted_at is null));
create policy community_comments_owner_insert on public.community_comments for insert to authenticated
with check(user_id=(select auth.uid()) and exists(select 1 from public.community_posts p where p.id=post_id and p.deleted_at is null));
create policy community_comments_owner_update on public.community_comments for update to authenticated
using(user_id=(select auth.uid()) or (select public.current_team_role()) in ('owner','founder','admin','moderator'))
with check(user_id=(select auth.uid()) or (select public.current_team_role()) in ('owner','founder','admin','moderator'));
create policy community_comments_owner_delete on public.community_comments for delete to authenticated
using(user_id=(select auth.uid()) or (select public.current_team_role()) in ('owner','founder','admin','moderator'));
insert into public.community_channels(slug,name_ar,name_en,description_ar,description_en,sort_order)
values ('announcements','الإعلانات','Announcements','تحديثات وأخبار المنصة الرسمية.','Official platform news and updates.',1),
('general','النقاش العام','General','تعارف ونقاشات المجتمع.','Introductions and community discussions.',2),
('questions','الأسئلة والمساعدة','Questions & Help','اطرح سؤالك واحصل على المساعدة.','Ask questions and get help.',3),
('showcase','اعرض أعمالك','Showcase','شارك مشاريعك وإنجازاتك.','Share your projects and wins.',4)
on conflict(slug) do nothing;
drop policy if exists lessons_authenticated_read on public.course_lessons;
create policy lessons_authenticated_read on public.course_lessons for select to authenticated
using((select public.current_team_role()) in ('owner','founder','admin','editor') or
(status='published' and exists(select 1 from public.course_sections s join public.courses c on c.id=s.course_id
where s.id=section_id and c.status='published' and (is_preview=true or c.access_type='free' or exists(
select 1 from public.course_entitlements e where e.user_id=auth.uid() and e.course_id=c.id and e.active=true and e.starts_at<=now() and (e.expires_at is null or e.expires_at>now()))))));
drop policy if exists progress_owner_insert on public.lesson_progress;
create policy progress_owner_insert on public.lesson_progress for insert to authenticated
with check(user_id=auth.uid() and exists(select 1 from public.course_lessons l join public.course_sections s on s.id=l.section_id join public.courses c on c.id=s.course_id
where l.id=lesson_id and c.status='published' and (c.access_type='free' or exists(select 1 from public.course_entitlements e where e.user_id=auth.uid() and e.course_id=c.id and e.active=true and e.starts_at<=now() and (e.expires_at is null or e.expires_at>now())))));
drop policy if exists progress_owner_update on public.lesson_progress;
create policy progress_owner_update on public.lesson_progress for update to authenticated
using(user_id=auth.uid()) with check(user_id=auth.uid() and exists(select 1 from public.course_lessons l join public.course_sections s on s.id=l.section_id join public.courses c on c.id=s.course_id
where l.id=lesson_id and c.status='published' and (c.access_type='free' or exists(select 1 from public.course_entitlements e where e.user_id=auth.uid() and e.course_id=c.id and e.active=true and e.starts_at<=now() and (e.expires_at is null or e.expires_at>now())))));
grant insert on public.course_enrollments to authenticated;
create policy enrollments_free_self_enroll on public.course_enrollments for insert to authenticated
with check(user_id=auth.uid() and status='active' and exists(select 1 from public.courses c where c.id=course_id and c.status='published' and c.access_type='free'));

do $$
begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='community_posts') then
  execute 'alter publication supabase_realtime add table public.community_posts';
 end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='community_comments') then
  execute 'alter publication supabase_realtime add table public.community_comments';
 end if;
end $$;
