
alter table public.portal_room_messages add column if not exists attachments jsonb not null default '[]'::jsonb;
create table if not exists public.portal_room_message_reactions (
 id uuid primary key default gen_random_uuid(),
 message_id uuid not null references public.portal_room_messages(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 reaction text not null check (char_length(reaction) between 1 and 16),
 created_at timestamptz not null default now(),
 unique(message_id,user_id,reaction)
);
alter table public.portal_room_message_reactions enable row level security;
drop policy if exists portal_reactions_member_read on public.portal_room_message_reactions;
create policy portal_reactions_member_read on public.portal_room_message_reactions for select to authenticated using (
 exists(select 1 from public.portal_room_messages m join public.portal_room_members rm on rm.room_id=m.room_id where m.id=message_id and rm.user_id=(select auth.uid()))
);
drop policy if exists portal_reactions_member_insert on public.portal_room_message_reactions;
create policy portal_reactions_member_insert on public.portal_room_message_reactions for insert to authenticated with check (
 user_id=(select auth.uid()) and exists(select 1 from public.portal_room_messages m join public.portal_room_members rm on rm.room_id=m.room_id where m.id=message_id and rm.user_id=(select auth.uid()))
);
drop policy if exists portal_reactions_owner_delete on public.portal_room_message_reactions;
create policy portal_reactions_owner_delete on public.portal_room_message_reactions for delete to authenticated using(user_id=(select auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('community-uploads','community-uploads',false,15728640,array['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','application/zip'])
on conflict(id) do update set public=false,file_size_limit=15728640,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists community_uploads_read_member on storage.objects;
create policy community_uploads_read_member on storage.objects for select to authenticated using(bucket_id='community-uploads' and exists(select 1 from public.portal_room_members rm where rm.room_id::text=split_part(name,'/',1) and rm.user_id=(select auth.uid())));
drop policy if exists community_uploads_insert_member on storage.objects;
create policy community_uploads_insert_member on storage.objects for insert to authenticated with check(bucket_id='community-uploads' and split_part(name,'/',2)=(select auth.uid())::text and exists(select 1 from public.portal_room_members rm where rm.room_id::text=split_part(name,'/',1) and rm.user_id=(select auth.uid())));
drop policy if exists community_uploads_delete_owner on storage.objects;
create policy community_uploads_delete_owner on storage.objects for delete to authenticated using(bucket_id='community-uploads' and split_part(name,'/',2)=(select auth.uid())::text);
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='portal_room_message_reactions') then
  alter publication supabase_realtime add table public.portal_room_message_reactions;
 end if;
end $$;
