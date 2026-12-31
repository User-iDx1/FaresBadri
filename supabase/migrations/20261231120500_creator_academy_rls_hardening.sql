-- Separate anonymous preview access from authenticated staff/entitlement checks.
drop policy if exists courses_public_or_staff_read on public.courses;
create policy courses_public_read on public.courses for select to anon using(status='published');
create policy courses_authenticated_read on public.courses for select to authenticated
using(status='published' or (select public.current_team_role()) in ('owner','founder','admin','editor'));
drop policy if exists sections_public_or_staff_read on public.course_sections;
create policy sections_public_read on public.course_sections for select to anon
using(exists(select 1 from public.courses c where c.id=course_id and c.status='published'));
create policy sections_authenticated_read on public.course_sections for select to authenticated
using(exists(select 1 from public.courses c where c.id=course_id and (c.status='published' or (select public.current_team_role()) in ('owner','founder','admin','editor'))));
drop policy if exists lessons_access_read on public.course_lessons;
create policy lessons_public_preview_read on public.course_lessons for select to anon
using(status='published' and is_preview=true and exists(select 1 from public.course_sections s join public.courses c on c.id=s.course_id where s.id=section_id and c.status='published'));
create policy lessons_authenticated_read on public.course_lessons for select to authenticated
using((select public.current_team_role()) in ('owner','founder','admin','editor') or
(status='published' and exists(select 1 from public.course_sections s join public.courses c on c.id=s.course_id
where s.id=section_id and c.status='published' and (is_preview=true or exists(
select 1 from public.course_entitlements e where e.user_id=auth.uid() and e.course_id=c.id
and e.active=true and e.starts_at<=now() and (e.expires_at is null or e.expires_at>now()))))));
drop policy if exists progress_owner_update on public.lesson_progress;
create policy progress_owner_update on public.lesson_progress for update to authenticated
using(user_id=auth.uid()) with check(user_id=auth.uid() and exists(
select 1 from public.course_lessons l join public.course_sections s on s.id=l.section_id
join public.course_entitlements e on e.course_id=s.course_id where l.id=lesson_id
and e.user_id=auth.uid() and e.active=true and e.starts_at<=now()
and (e.expires_at is null or e.expires_at>now())));
