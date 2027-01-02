revoke all on function public.accept_team_invitation() from public,anon;
grant execute on function public.accept_team_invitation() to authenticated;
revoke all on function public.admin_add_portal_room_member(uuid,text,text) from public,anon;
grant execute on function public.admin_add_portal_room_member(uuid,text,text) to authenticated;
revoke all on function public.current_team_role() from public,anon;
grant execute on function public.current_team_role() to authenticated;
revoke all on function public.is_site_admin() from public,anon;
grant execute on function public.is_site_admin() to authenticated;
