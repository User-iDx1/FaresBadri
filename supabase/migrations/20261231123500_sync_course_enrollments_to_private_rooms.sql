create or replace function public.sync_portal_course_enrollment()
returns trigger language plpgsql security definer set search_path=public,auth as $$
begin
 if tg_op='DELETE' then
  delete from public.portal_room_members m using public.portal_rooms r
   where m.room_id=r.id and r.room_type='course' and r.course_id=old.course_id and m.user_id=old.user_id;
  return old;
 end if;
 if new.status in ('active','completed') then
  insert into public.portal_room_members(room_id,user_id,member_role)
   select r.id,new.user_id,'member' from public.portal_rooms r
   where r.room_type='course' and r.course_id=new.course_id and r.is_active
  on conflict(room_id,user_id) do nothing;
 else
  delete from public.portal_room_members m using public.portal_rooms r
   where m.room_id=r.id and r.room_type='course' and r.course_id=new.course_id and m.user_id=new.user_id;
 end if;
 return new;
end $$;
revoke all on function public.sync_portal_course_enrollment() from public,anon,authenticated;
drop trigger if exists sync_portal_course_enrollment on public.course_enrollments;
create trigger sync_portal_course_enrollment after insert or update of status,course_id or delete on public.course_enrollments
for each row execute function public.sync_portal_course_enrollment();
create or replace function public.sync_portal_course_room()
returns trigger language plpgsql security definer set search_path=public,auth as $$
begin
 if new.room_type='course' and new.course_id is not null then
  insert into public.portal_room_members(room_id,user_id,member_role)
   select new.id,e.user_id,'member' from public.course_enrollments e
   where e.course_id=new.course_id and e.status in ('active','completed')
  on conflict(room_id,user_id) do nothing;
 end if;
 return new;
end $$;
revoke all on function public.sync_portal_course_room() from public,anon,authenticated;
drop trigger if exists sync_portal_course_room on public.portal_rooms;
create trigger sync_portal_course_room after insert or update of room_type,course_id,is_active on public.portal_rooms
for each row execute function public.sync_portal_course_room();