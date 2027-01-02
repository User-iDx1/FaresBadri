drop policy if exists portal_messages_own_update on public.portal_room_messages;
create policy portal_messages_own_update on public.portal_room_messages for update to authenticated
using (user_id=(select auth.uid()) and private.portal_can_send(room_id,(select auth.uid())))
with check (user_id=(select auth.uid()) and private.portal_can_send(room_id,(select auth.uid())));
