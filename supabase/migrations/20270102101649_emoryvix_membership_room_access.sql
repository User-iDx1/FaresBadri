alter table public.portal_rooms
  add column if not exists required_plan text not null default 'manual'
  check (required_plan in ('manual','free','pro','elite'));
alter table public.portal_room_members
  add column if not exists access_source text not null default 'manual'
  check (access_source in ('manual','membership'));
create index if not exists portal_rooms_required_plan_idx on public.portal_rooms(required_plan,is_active);
create index if not exists portal_room_members_access_source_idx on public.portal_room_members(user_id,access_source,room_id);
