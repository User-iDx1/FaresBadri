create table if not exists public.portal_rooms (
 id uuid primary key default gen_random_uuid(),
 room_type text not null check (room_type in ('client','course','student','community')),
 title text not null check (char_length(trim(title)) between 2 and 140),
 description text not null default '' check (char_length(description)<=1200),
 course_id uuid references public.courses(id) on delete set null,
 is_active boolean not null default true,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.portal_room_members (
 room_id uuid not null references public.portal_rooms(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 member_role text not null default 'member' check (member_role in ('owner','moderator','member')),
 joined_at timestamptz not null default now(),
 primary key(room_id,user_id)
);
create table if not exists public.portal_room_messages (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.portal_rooms(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(trim(body)) between 1 and 4000),
 created_at timestamptz not null default now(),
 edited_at timestamptz
);
create index if not exists portal_room_messages_room_time_idx on public.portal_room_messages(room_id,created_at desc);
create index if not exists portal_room_members_user_idx on public.portal_room_members(user_id,room_id);
alter table public.portal_rooms enable row level security;
alter table public.portal_room_members enable row level security;
alter table public.portal_room_messages enable row level security;
drop policy if exists portal_rooms_member_read on public.portal_rooms;
create policy portal_rooms_member_read on public.portal_rooms for select to authenticated using (is_active and exists(select 1 from public.portal_room_members m where m.room_id=id and m.user_id=(select auth.uid())));
drop policy if exists portal_rooms_admin_all on public.portal_rooms;
create policy portal_rooms_admin_all on public.portal_rooms for all to authenticated using(public.is_site_admin()) with check(public.is_site_admin());
drop policy if exists portal_members_self_or_admin_read on public.portal_room_members;
create policy portal_members_self_or_admin_read on public.portal_room_members for select to authenticated using(user_id=(select auth.uid()) or public.is_site_admin());
drop policy if exists portal_members_admin_manage on public.portal_room_members;
create policy portal_members_admin_manage on public.portal_room_members for all to authenticated using(public.is_site_admin()) with check(public.is_site_admin());
drop policy if exists portal_messages_member_read on public.portal_room_messages;
create policy portal_messages_member_read on public.portal_room_messages for select to authenticated using(exists(select 1 from public.portal_room_members m where m.room_id=portal_room_messages.room_id and m.user_id=(select auth.uid())));
drop policy if exists portal_messages_member_insert on public.portal_room_messages;
create policy portal_messages_member_insert on public.portal_room_messages for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.portal_room_members m where m.room_id=portal_room_messages.room_id and m.user_id=(select auth.uid())));
drop policy if exists portal_messages_own_update on public.portal_room_messages;
create policy portal_messages_own_update on public.portal_room_messages for update to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.portal_room_members m where m.room_id=portal_room_messages.room_id and m.user_id=(select auth.uid()))) with check(user_id=(select auth.uid()));
drop policy if exists portal_messages_own_delete on public.portal_room_messages;
create policy portal_messages_own_delete on public.portal_room_messages for delete to authenticated using(user_id=(select auth.uid()) or public.is_site_admin());
grant select on public.portal_rooms,public.portal_room_members,public.portal_room_messages to authenticated;
grant insert,update,delete on public.portal_room_messages to authenticated;
grant insert,update,delete on public.portal_rooms,public.portal_room_members to authenticated;
create or replace function public.admin_add_portal_room_member(p_room_id uuid,p_email text,p_role text default 'member')
returns boolean language plpgsql security definer set search_path=public,auth as $$
declare v_user uuid;
begin
 if not public.is_site_admin() then raise exception 'not_authorized'; end if;
 if p_role not in ('owner','moderator','member') then raise exception 'invalid_role'; end if;
 select id into v_user from auth.users where lower(email)=lower(trim(p_email)) limit 1;
 if v_user is null then raise exception 'user_not_found'; end if;
 insert into public.portal_room_members(room_id,user_id,member_role) values(p_room_id,v_user,p_role)
 on conflict(room_id,user_id) do update set member_role=excluded.member_role;
 return true;
end $$;
revoke all on function public.admin_add_portal_room_member(uuid,text,text) from public,anon;
grant execute on function public.admin_add_portal_room_member(uuid,text,text) to authenticated;
