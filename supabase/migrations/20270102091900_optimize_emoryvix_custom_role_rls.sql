drop policy if exists portal_custom_roles_member_read on public.portal_custom_roles;
drop policy if exists portal_custom_roles_staff_manage on public.portal_custom_roles;
create policy portal_custom_roles_member_or_staff_read on public.portal_custom_roles for select to authenticated
using (exists(select 1 from public.portal_room_members m where m.room_id=portal_custom_roles.room_id and m.user_id=(select auth.uid()))
 or (select private.current_team_role())=any(array['owner','founder','admin','moderator']));
create policy portal_custom_roles_staff_insert on public.portal_custom_roles for insert to authenticated
with check ((select private.current_team_role())=any(array['owner','founder','admin','moderator']));
create policy portal_custom_roles_staff_update on public.portal_custom_roles for update to authenticated
using ((select private.current_team_role())=any(array['owner','founder','admin','moderator']))
with check ((select private.current_team_role())=any(array['owner','founder','admin','moderator']));
create policy portal_custom_roles_staff_delete on public.portal_custom_roles for delete to authenticated
using ((select private.current_team_role())=any(array['owner','founder','admin','moderator']));
drop policy if exists portal_custom_role_members_member_read on public.portal_custom_role_members;
drop policy if exists portal_custom_role_members_staff_manage on public.portal_custom_role_members;
create policy portal_custom_role_members_member_or_staff_read on public.portal_custom_role_members for select to authenticated
using (exists(select 1 from public.portal_custom_roles r join public.portal_room_members m on m.room_id=r.room_id where r.id=portal_custom_role_members.role_id and m.user_id=(select auth.uid()))
 or (select private.current_team_role())=any(array['owner','founder','admin','moderator']));
create policy portal_custom_role_members_staff_insert on public.portal_custom_role_members for insert to authenticated
with check ((select private.current_team_role())=any(array['owner','founder','admin','moderator']));
create policy portal_custom_role_members_staff_delete on public.portal_custom_role_members for delete to authenticated
using ((select private.current_team_role())=any(array['owner','founder','admin','moderator']));
