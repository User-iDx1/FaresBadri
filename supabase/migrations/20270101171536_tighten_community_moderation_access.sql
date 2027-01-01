-- Tighten moderator and report access without changing the broader analytics helper.
create or replace function public.admin_add_portal_room_member(
  p_room_id uuid,
  p_email text,
  p_role text default 'member'
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid;
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if auth.uid() is null
     or coalesce(private.current_team_role() in ('owner','founder','admin','moderator'), false) is not true then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_room_id is null or v_email = '' or p_role is null
     or p_role not in ('owner','moderator','member') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  select u.id into v_user
  from auth.users u
  where lower(u.email) = v_email and u.email_confirmed_at is not null
  limit 1;
  if v_user is null then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;
  insert into public.portal_room_members(room_id,user_id,member_role)
  values(p_room_id,v_user,p_role)
  on conflict(room_id,user_id) do update set member_role=excluded.member_role;
  return true;
end
$function$;

drop policy if exists community_reports_read_own_or_admin on public.community_reports;
create policy community_reports_read_own_or_admin
on public.community_reports for select to authenticated
using (reporter_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists community_reports_update_admin on public.community_reports;
create policy community_reports_update_admin
on public.community_reports for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

drop policy if exists portal_members_admin_manage on public.portal_room_members;
create policy portal_members_admin_manage
on public.portal_room_members for all to authenticated
using ((select private.current_team_role()) in ('owner','founder','admin','moderator'))
with check ((select private.current_team_role()) in ('owner','founder','admin','moderator'));

drop policy if exists portal_members_self_or_admin_read on public.portal_room_members;
create policy portal_members_self_or_admin_read
on public.portal_room_members for select to authenticated
using (user_id = (select auth.uid()) or (select private.current_team_role()) in ('owner','founder','admin','moderator'));

drop policy if exists portal_rooms_admin_all on public.portal_rooms;
create policy portal_rooms_admin_all
on public.portal_rooms for all to authenticated
using ((select private.current_team_role()) in ('owner','founder','admin','moderator'))
with check ((select private.current_team_role()) in ('owner','founder','admin','moderator'));

drop policy if exists portal_messages_own_delete on public.portal_room_messages;
create policy portal_messages_own_delete
on public.portal_room_messages for delete to authenticated
using (user_id = (select auth.uid()) or (select private.current_team_role()) in ('owner','founder','admin','moderator'));
