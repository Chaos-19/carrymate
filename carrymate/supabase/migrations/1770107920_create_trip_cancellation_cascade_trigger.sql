-- Migration: create_trip_cancellation_cascade_trigger
-- Created at: 1770107920

-- When a trip is cancelled, automatically cancel pending/accepted bookings.
-- Booking status notifications are then emitted by the booking status trigger.

CREATE OR REPLACE FUNCTION public.handle_trip_cancellation_cascade()
RETURNS trigger AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM NEW.status THEN
    UPDATE public.bookings
    SET
      status = 'cancelled',
      updated_at = NOW()
    WHERE trip_id = NEW.id
      AND status IN ('pending', 'accepted');
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_trip_cancelled_cascade_bookings ON public.trips;
CREATE TRIGGER on_trip_cancelled_cascade_bookings
  AFTER UPDATE OF status ON public.trips
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.handle_trip_cancellation_cascade();

