-- Migration: validate_booking_weight_capacity
-- Created at: 20260226101000

-- Prevent over-capacity bookings for a trip.
-- Applies to bookings in pending/accepted states and is safe under concurrency
-- by locking the related trip row while checking capacity.

CREATE OR REPLACE FUNCTION public.validate_booking_weight_capacity()
RETURNS trigger AS $$
DECLARE
  trip_capacity numeric;
  reserved_weight numeric;
  remaining_weight numeric;
BEGIN
  -- Only states that reserve capacity should be validated.
  IF NEW.status IS NULL OR NEW.status NOT IN ('pending', 'accepted') THEN
    RETURN NEW;
  END IF;

  IF NEW.weight_requested IS NULL OR NEW.weight_requested <= 0 THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      MESSAGE = 'Invalid booking weight.',
      DETAIL = 'weight_requested must be greater than 0.';
  END IF;

  -- Lock trip row to avoid race conditions with concurrent inserts/updates.
  SELECT t.available_weight
  INTO trip_capacity
  FROM public.trips t
  WHERE t.id = NEW.trip_id
  FOR UPDATE;

  IF trip_capacity IS NULL THEN
    RAISE EXCEPTION USING
      ERRCODE = '23503',
      MESSAGE = 'Trip not found for booking validation.';
  END IF;

  SELECT COALESCE(SUM(b.weight_requested), 0)
  INTO reserved_weight
  FROM public.bookings b
  WHERE b.trip_id = NEW.trip_id
    AND b.status IN ('pending', 'accepted')
    AND (NEW.id IS NULL OR b.id <> NEW.id);

  remaining_weight := GREATEST(trip_capacity - reserved_weight, 0);

  IF NEW.weight_requested > remaining_weight THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'Requested weight exceeds remaining capacity.',
      DETAIL = format(
        'Requested %skg but only %skg remains for this trip.',
        NEW.weight_requested,
        remaining_weight
      ),
      HINT = 'Reduce package weight or choose another trip.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_booking_validate_weight_capacity ON public.bookings;
CREATE TRIGGER on_booking_validate_weight_capacity
  BEFORE INSERT OR UPDATE OF trip_id, weight_requested, status
  ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_booking_weight_capacity();

