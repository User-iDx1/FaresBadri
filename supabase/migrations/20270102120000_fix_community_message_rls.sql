-- Allow trusted workspace staff to read and send in active rooms,
-- while regular members remain restricted by room membership and custom role permissions.
CREATE OR REPLACE FUNCTION private.portal_can_send(p_room_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT
    CASE
      WHEN (SELECT private.current_team_role()) = ANY (ARRAY['owner','founder','admin','moderator']::text[])
      THEN EXISTS (
        SELECT 1
        FROM public.portal_rooms r
        WHERE r.id = p_room_id AND r.is_active = true
      )
      ELSE EXISTS (
        SELECT 1
        FROM public.portal_room_members m
        WHERE m.room_id = p_room_id
          AND m.user_id = p_user_id
          AND (
            m.member_role IN ('owner','moderator')
            OR NOT EXISTS (
              SELECT 1
              FROM public.portal_custom_role_members rm
              JOIN public.portal_custom_roles r ON r.id = rm.role_id
              WHERE rm.user_id = p_user_id AND r.room_id = p_room_id
            )
            OR EXISTS (
              SELECT 1
              FROM public.portal_custom_role_members rm
              JOIN public.portal_custom_roles r ON r.id = rm.role_id
              WHERE rm.user_id = p_user_id
                AND r.room_id = p_room_id
                AND COALESCE((r.permissions ->> 'send_messages')::boolean, false)
            )
          )
      )
    END;
$function$;

DROP POLICY IF EXISTS portal_messages_member_read ON public.portal_room_messages;
CREATE POLICY portal_messages_member_read
ON public.portal_room_messages
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.portal_room_members m
    WHERE m.room_id = portal_room_messages.room_id
      AND m.user_id = (SELECT auth.uid())
  )
  OR (SELECT private.current_team_role()) = ANY (ARRAY['owner','founder','admin','moderator']::text[])
);
