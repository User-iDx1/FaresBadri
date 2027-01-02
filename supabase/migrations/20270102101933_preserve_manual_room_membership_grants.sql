create or replace function public.admin_add_portal_room_member(
  p_room_id uuid,
  p_email text,
  p_role text default 'member'
) returns boolean
language plpgsql
security definer
set search_path to ''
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
  insert into public.portal_room_members(room_id,user_id,member_role,access_source)
  values(p_room_id,v_user,p_role,'manual')
  on conflict(room_id,user_id) do update
    set member_role=excluded.member_role, access_source='manual';
  return true;
end
$function$;
