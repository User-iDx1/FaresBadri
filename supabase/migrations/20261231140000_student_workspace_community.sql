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

create or replace function private.grant_course_access(p_email text,p_course_id uuid,p_expires_at timestamptz default null)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public, private, auth
as $$
declare v_role text; v_user_id uuid; v_entitlement_id uuid; v_email text := lower(trim(p_email));
begin
 v_role := public.current_team_role();
 if v_role not in ('owner','founder','admin') then raise exception 'Not authorized to grant course access' using errcode='42501'; end if;
 if v_email is null or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise exception 'Invalid student email' using errcode='22023'; end if;
 if p_expires_at is not null and p_expires_at <= now() then raise exception 'Expiry must be in the future' using errcode='22023'; end if;
 select id into v_user_id from auth.users where lower(email)=v_email and email_confirmed_at is not null limit 1;
 if v_user_id is null then raise exception 'No confirmed account exists for this email' using errcode='P0002'; end if;
 if not exists(select 1 from public.courses where id=p_course_id and status='published') then raise exception 'Published course not found' using errcode='P0002'; end if;
 insert into public.course_entitlements(user_id,course_id,source,active,starts_at,expires_at,granted_by) values(v_user_id,p_course_id,'manual',true,now(),p_expires_at,auth.uid()) returning id into v_entitlement_id;
 insert into public.course_enrollments(user_id,course_id,status,enrolled_at) values(v_user_id,p_course_id,'active',now()) on conflict(user_id,course_id) do update set status='active',completed_at=null;
 insert into public.platform_audit_log(actor_user_id,actor_email,action,resource_type,resource_id,details)
 values(auth.uid(),coalesce((select email from auth.users where id=auth.uid()),''),'grant','course_entitlement',v_entitlement_id::text,jsonb_build_object('student_email',v_email,'course_id',p_course_id,'expires_at',p_expires_at));
 return v_entitlement_id;
end $$;
revoke all on function private.grant_course_access(text,uuid,timestamptz) from public,anon;
grant execute on function private.grant_course_access(text,uuid,timestamptz) to authenticated;
create or replace function public.admin_grant_course_access(p_email text,p_course_id uuid,p_expires_at timestamptz default null)
returns uuid language sql security invoker set search_path = public, private
as $$ select private.grant_course_access(p_email,p_course_id,p_expires_at); $$;
revoke all on function public.admin_grant_course_access(text,uuid,timestamptz) from public,anon;
grant execute on function public.admin_grant_course_access(text,uuid,timestamptz) to authenticated;

create or replace function private.limit_community_posts()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,private,auth
as $$
declare n integer;
begin
 if auth.uid() is null or new.user_id<>auth.uid() then raise exception 'Invalid community author' using errcode='42501'; end if;
 select count(*) into n from public.community_posts where user_id=new.user_id and created_at>now()-interval '1 hour';
 if n>=10 then raise exception 'Post limit reached. Try again later.' using errcode='P0001'; end if;
 return new;
end $$;
create or replace function private.limit_community_comments()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,private,auth
as $$
declare n integer;
begin
 if auth.uid() is null or new.user_id<>auth.uid() then raise exception 'Invalid community author' using errcode='42501'; end if;
 select count(*) into n from public.community_comments where user_id=new.user_id and created_at>now()-interval '1 hour';
 if n>=30 then raise exception 'Reply limit reached. Try again later.' using errcode='P0001'; end if;
 return new;
end $$;
revoke all on function private.limit_community_posts() from public,anon,authenticated;
revoke all on function private.limit_community_comments() from public,anon,authenticated;
drop trigger if exists community_posts_rate_limit on public.community_posts;
create trigger community_posts_rate_limit before insert on public.community_posts for each row execute function private.limit_community_posts();
drop trigger if exists community_comments_rate_limit on public.community_comments;
create trigger community_comments_rate_limit before insert on public.community_comments for each row execute function private.limit_community_comments();
