-- Migration: harden_booking_integrity_and_policies
-- Created at: 20260227120000

-- Prevent duplicate open booking requests (pending/accepted) per sender + trip.
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_trip_sender_open_unique
ON public.bookings (trip_id, sender_id)
WHERE status IN ('pending', 'accepted');

-- Restrict booking status transitions to valid role-based transitions.
CREATE OR REPLACE FUNCTION public.enforce_booking_status_transition()
RETURNS trigger AS $$
DECLARE
  actor_claim text;
  actor_id uuid;
  transition_allowed boolean := false;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  actor_claim := current_setting('request.jwt.claim.sub', true);
  BEGIN
    IF actor_claim IS NOT NULL AND actor_claim <> '' THEN
      actor_id := actor_claim::uuid;
    END IF;
  EXCEPTION
    WHEN others THEN
      actor_id := NULL;
  END;

  IF actor_id IS NULL THEN
    RAISE EXCEPTION USING
      ERRCODE = '42501',
      MESSAGE = 'Unauthenticated booking status change is not allowed.';
  END IF;

  IF OLD.status IN ('rejected', 'cancelled', 'completed') THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'Terminal bookings cannot be reopened.';
  END IF;

  IF OLD.status = 'pending'
     AND NEW.status = 'accepted'
     AND actor_id = OLD.traveler_id THEN
    transition_allowed := true;
  ELSIF OLD.status = 'pending'
     AND NEW.status = 'rejected'
     AND actor_id = OLD.traveler_id THEN
    transition_allowed := true;
  ELSIF OLD.status = 'pending'
     AND NEW.status = 'cancelled'
     AND actor_id IN (OLD.sender_id, OLD.traveler_id) THEN
    transition_allowed := true;
  ELSIF OLD.status = 'accepted'
     AND NEW.status = 'completed'
     AND actor_id = OLD.traveler_id THEN
    transition_allowed := true;
  ELSIF OLD.status = 'accepted'
     AND NEW.status = 'cancelled'
     AND actor_id IN (OLD.sender_id, OLD.traveler_id) THEN
    transition_allowed := true;
  END IF;

  IF NOT transition_allowed THEN
    RAISE EXCEPTION USING
      ERRCODE = '42501',
      MESSAGE = 'Invalid booking status transition.',
      DETAIL = format(
        'Transition %s -> %s is not allowed for this user.',
        OLD.status,
        NEW.status
      );
  END IF;

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_booking_status_transition_guard ON public.bookings;
CREATE TRIGGER on_booking_status_transition_guard
  BEFORE UPDATE OF status
  ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_booking_status_transition();

-- Keep booking update policy strict on both old and new rows.
DROP POLICY IF EXISTS "Involved users can update bookings" ON public.bookings;
CREATE POLICY "Involved users can update bookings"
  ON public.bookings
  FOR UPDATE
  USING (auth.uid() = sender_id OR auth.uid() = traveler_id)
  WITH CHECK (auth.uid() = sender_id OR auth.uid() = traveler_id);

-- Avoid allowing arbitrary insertion of notifications for unrelated users.
DROP POLICY IF EXISTS "Users can insert notifications for others" ON public.notifications;
DROP POLICY IF EXISTS "Users can insert own notifications" ON public.notifications;
CREATE POLICY "Users can insert own notifications"
  ON public.notifications
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Provide a safe way to fetch remaining capacity with full visibility.
CREATE OR REPLACE FUNCTION public.get_trip_remaining_weight(p_trip_id uuid)
RETURNS numeric AS $$
DECLARE
  trip_capacity numeric;
  reserved_weight numeric;
BEGIN
  IF p_trip_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT t.available_weight
  INTO trip_capacity
  FROM public.trips t
  WHERE t.id = p_trip_id;

  IF trip_capacity IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(SUM(b.weight_requested), 0)
  INTO reserved_weight
  FROM public.bookings b
  WHERE b.trip_id = p_trip_id
    AND b.status IN ('pending', 'accepted');

  RETURN GREATEST(trip_capacity - reserved_weight, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

REVOKE ALL ON FUNCTION public.get_trip_remaining_weight(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_trip_remaining_weight(uuid) TO authenticated;
