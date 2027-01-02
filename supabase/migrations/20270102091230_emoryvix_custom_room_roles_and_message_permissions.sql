create schema if not exists private;
create table if not exists public.portal_custom_roles (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.portal_rooms(id) on delete cascade,
 name text not null check (char_length(trim(name)) between 2 and 40),
 color text not null default '#5865F2' check (color ~ '^#[0-9A-Fa-f]{6}$'),
 position integer not null default 0 check (position between 0 and 1000),
 permissions jsonb not null default '{"view_room":true,"send_messages":true,"manage_messages":false,"manage_members":false}'::jsonb,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(room_id,name)
);
create table if not exists public.portal_custom_role_members (
 role_id uuid not null references public.portal_custom_roles(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 assigned_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 primary key(role_id,user_id)
);
alter table public.portal_custom_roles enable row level security;
alter table public.portal_custom_role_members enable row level security;
grant usage on schema public to authenticated;
grant select,insert,update,delete on public.portal_custom_roles to authenticated;
grant select,insert,delete on public.portal_custom_role_members to authenticated;
grant usage on schema private to authenticated;
create policy portal_custom_roles_member_read on public.portal_custom_roles for select to authenticated
using (exists(select 1 from public.portal_room_members m where m.room_id=portal_custom_roles.room_id and m.user_id=(select auth.uid())));
create policy portal_custom_roles_staff_manage on public.portal_custom_roles for all to authenticated
using ((select private.current_team_role())=any(array['owner','founder','admin','moderator']))
with check ((select private.current_team_role())=any(array['owner','founder','admin','moderator']));
create policy portal_custom_role_members_member_read on public.portal_custom_role_members for select to authenticated
using (exists(select 1 from public.portal_custom_roles r join public.portal_room_members m on m.room_id=r.room_id where r.id=portal_custom_role_members.role_id and m.user_id=(select auth.uid())));
create policy portal_custom_role_members_staff_manage on public.portal_custom_role_members for all to authenticated
using ((select private.current_team_role())=any(array['owner','founder','admin','moderator']))
with check ((select private.current_team_role())=any(array['owner','founder','admin','moderator']));
create or replace function private.portal_can_send(p_room_id uuid,p_user_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(select 1 from public.portal_room_members m where m.room_id=p_room_id and m.user_id=p_user_id and
 (m.member_role in ('owner','moderator')
 or exists(select 1 from public.portal_custom_role_members rm join public.portal_custom_roles r on r.id=rm.role_id where rm.user_id=p_user_id and r.room_id=p_room_id and coalesce((r.permissions->>'send_messages')::boolean,false))
 or not exists(select 1 from public.portal_custom_role_members rm join public.portal_custom_roles r on r.id=rm.role_id where rm.user_id=p_user_id and r.room_id=p_room_id)))
 or (select private.current_team_role())=any(array['owner','founder','admin']);
$$;
revoke all on function private.portal_can_send(uuid,uuid) from public,anon;
grant execute on function private.portal_can_send(uuid,uuid) to authenticated;
drop policy if exists portal_messages_member_insert on public.portal_room_messages;
create policy portal_messages_member_insert on public.portal_room_messages for insert to authenticated
with check (user_id=(select auth.uid()) and private.portal_can_send(room_id,(select auth.uid())));
