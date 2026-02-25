-- Migration: create_booking_request_notification_trigger
-- Created at: 1770107916

-- Ensure booking request notifications are created server-side on booking insert.
-- This removes dependency on client-side notification insertion.

-- Optional uniqueness guard to avoid duplicate booking_request notifications per booking.
CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_booking_request_unique
ON notifications (user_id, type, ((data->>'booking_id')))
WHERE type = 'booking_request' AND data ? 'booking_id';

CREATE OR REPLACE FUNCTION public.handle_booking_request_notification()
RETURNS trigger AS $$
BEGIN
  IF NEW.status = 'pending' THEN
    INSERT INTO public.notifications (
      user_id,
      type,
      title,
      body,
      data,
      is_read,
      created_at
    )
    VALUES (
      NEW.traveler_id,
      'booking_request',
      'New Booking Request',
      'You received a new booking request.',
      jsonb_build_object(
        'booking_id', NEW.id,
        'trip_id', NEW.trip_id,
        'sender_id', NEW.sender_id
      ),
      false,
      NOW()
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_booking_created_notify_traveler ON public.bookings;
CREATE TRIGGER on_booking_created_notify_traveler
  AFTER INSERT ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_booking_request_notification();

