create table if not exists public.site_reviews (
 id uuid primary key default gen_random_uuid(),
 user_id uuid references auth.users(id) on delete set null,
 display_name text not null check (char_length(trim(display_name)) between 2 and 80),
 role_label text not null default '',
 review_ar text not null default '',
 review_en text not null default '',
 rating smallint not null default 5 check (rating between 1 and 5),
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.site_reviews enable row level security;
drop policy if exists site_reviews_public_read on public.site_reviews;
create policy site_reviews_public_read on public.site_reviews for select to anon, authenticated using (status='approved');
drop policy if exists site_reviews_member_insert on public.site_reviews;
create policy site_reviews_member_insert on public.site_reviews for insert to authenticated with check (auth.uid()=user_id and status='pending');
drop policy if exists site_reviews_admin_read on public.site_reviews;
create policy site_reviews_admin_read on public.site_reviews for select to authenticated using (public.current_team_role() in ('owner','founder','admin'));
drop policy if exists site_reviews_admin_update on public.site_reviews;
create policy site_reviews_admin_update on public.site_reviews for update to authenticated using (public.current_team_role() in ('owner','founder','admin')) with check (public.current_team_role() in ('owner','founder','admin'));
grant select on public.site_reviews to anon,authenticated;
grant insert on public.site_reviews to authenticated;
grant update on public.site_reviews to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('academy-videos','academy-videos',false,2147483648,array['video/mp4','video/webm','video/quicktime','video/x-m4v'])
on conflict (id) do update set public=false,file_size_limit=2147483648,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists academy_video_team_insert on storage.objects;
create policy academy_video_team_insert on storage.objects for insert to authenticated with check (bucket_id='academy-videos' and public.current_team_role() is not null);
drop policy if exists academy_video_team_update on storage.objects;
create policy academy_video_team_update on storage.objects for update to authenticated using (bucket_id='academy-videos' and public.current_team_role() is not null) with check (bucket_id='academy-videos' and public.current_team_role() is not null);
