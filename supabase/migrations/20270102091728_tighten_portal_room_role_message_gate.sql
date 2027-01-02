create or replace function private.portal_can_send(p_room_id uuid,p_user_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(select 1 from public.portal_room_members m where m.room_id=p_room_id and m.user_id=p_user_id and
 (m.member_role in ('owner','moderator')
 or (select private.current_team_role())=any(array['owner','founder','admin'])
 or not exists(select 1 from public.portal_custom_role_members rm join public.portal_custom_roles r on r.id=rm.role_id where rm.user_id=p_user_id and r.room_id=p_room_id)
 or exists(select 1 from public.portal_custom_role_members rm join public.portal_custom_roles r on r.id=rm.role_id where rm.user_id=p_user_id and r.room_id=p_room_id and coalesce((r.permissions->>'send_messages')::boolean,false)));
$$;
revoke all on function private.portal_can_send(uuid,uuid) from public,anon;
grant execute on function private.portal_can_send(uuid,uuid) to authenticated;
