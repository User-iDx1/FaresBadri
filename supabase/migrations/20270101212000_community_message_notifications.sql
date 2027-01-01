drop policy if exists community_notifications_insert_related on public.community_notifications;
create policy community_notifications_insert_related on public.community_notifications
for insert to authenticated
with check (
 actor_id=(select auth.uid())
 and recipient_id<>(select auth.uid())
 and (
   exists(
     select 1 from public.community_direct_messages d
     where d.sender_id=(select auth.uid())
       and d.recipient_id=community_notifications.recipient_id
       and d.created_at>now()-interval '2 minutes'
   )
   or exists(
     select 1 from public.portal_room_members a
     join public.portal_room_members b on b.room_id=a.room_id
     where a.user_id=(select auth.uid())
       and b.user_id=community_notifications.recipient_id
   )
 )
);
