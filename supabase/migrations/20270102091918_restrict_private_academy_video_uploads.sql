drop policy if exists academy_video_team_insert on storage.objects;
create policy academy_video_team_insert on storage.objects for insert to authenticated
with check (bucket_id='academy-videos' and (select private.current_team_role())=any(array['owner','founder','admin','editor','instructor']));
drop policy if exists academy_video_team_update on storage.objects;
create policy academy_video_team_update on storage.objects for update to authenticated
using (bucket_id='academy-videos' and (select private.current_team_role())=any(array['owner','founder','admin','editor','instructor']))
with check (bucket_id='academy-videos' and (select private.current_team_role())=any(array['owner','founder','admin','editor','instructor']));
