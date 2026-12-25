-- Scoped Realtime authorization for video-consult signaling topics.
--
-- Why: ConsultRoom originally tried a PRIVATE channel (`consult-<uuid>`).
-- The existing permissive SELECT policy on realtime.messages let the private
-- join succeed, but there was no INSERT policy granting broadcast/presence
-- sends on consult-* topics, so hello/offer/ICE/presence were silently
-- dropped and both sides stayed on "waiting" (2026-12-25 incident).
--
-- The client now uses a deterministic public channel so calls work without
-- this migration. Apply this migration (and only then switch the client back
-- to private:true, on BOTH sides together) to enforce participant-only
-- signaling at the Realtime layer as well.
--
-- can_chat_appointment(auth.uid(), appointment_id) already restricts to the
-- confirmed appointment's doctor/patient. Note realtime topic here is
-- 'consult-<uuid>'; the stored topic may carry the 'realtime:' prefix
-- depending on client version, so match both.

DROP POLICY IF EXISTS consult_topic_select ON realtime.messages;
CREATE POLICY consult_topic_select ON realtime.messages
  FOR SELECT TO authenticated
  USING (
    (topic LIKE 'consult-%' OR topic LIKE 'realtime:consult-%')
    AND public.can_chat_appointment(
      auth.uid(),
      NULLIF(substring(topic FROM 'consult-(.*)$'), '')::uuid
    )
  );

DROP POLICY IF EXISTS consult_topic_insert ON realtime.messages;
CREATE POLICY consult_topic_insert ON realtime.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    (topic LIKE 'consult-%' OR topic LIKE 'realtime:consult-%')
    AND public.can_chat_appointment(
      auth.uid(),
      NULLIF(substring(topic FROM 'consult-(.*)$'), '')::uuid
    )
  );
