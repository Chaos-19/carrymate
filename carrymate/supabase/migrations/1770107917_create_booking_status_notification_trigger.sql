-- Migration: create_booking_status_notification_trigger
-- Created at: 1770107917

-- Create notifications when booking status changes.
-- Server-side trigger keeps notification delivery independent of client logic.

CREATE OR REPLACE FUNCTION public.handle_booking_status_notification()
RETURNS trigger AS $$
DECLARE
  actor_claim text;
  actor_id uuid;
  target_user_id uuid;
  notification_type text;
  notification_title text;
  notification_body text;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  IF NEW.status NOT IN ('accepted', 'rejected', 'completed', 'cancelled') THEN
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

  IF NEW.status = 'accepted' THEN
    target_user_id := NEW.sender_id;
    notification_type := 'booking_accepted';
    notification_title := 'Booking Accepted';
    notification_body := 'Your booking request has been accepted.';
  ELSIF NEW.status = 'rejected' THEN
    target_user_id := NEW.sender_id;
    notification_type := 'booking_rejected';
    notification_title := 'Booking Declined';
    notification_body := 'Your booking request has been declined.';
  ELSIF NEW.status = 'completed' THEN
    target_user_id := NEW.sender_id;
    notification_type := 'booking_completed';
    notification_title := 'Delivery Completed';
    notification_body := 'Your booking has been marked as completed.';
  ELSE
    target_user_id := CASE
      WHEN actor_id = NEW.sender_id THEN NEW.traveler_id
      WHEN actor_id = NEW.traveler_id THEN NEW.sender_id
      ELSE NEW.sender_id
    END;
    notification_type := 'booking_cancelled';
    notification_title := 'Booking Cancelled';
    notification_body := 'A booking was cancelled.';
  END IF;

  IF target_user_id IS NOT NULL THEN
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
      target_user_id,
      notification_type,
      notification_title,
      notification_body,
      jsonb_build_object(
        'booking_id', NEW.id,
        'trip_id', NEW.trip_id,
        'status', NEW.status
      ),
      false,
      NOW()
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_booking_status_changed_notify_participant ON public.bookings;
CREATE TRIGGER on_booking_status_changed_notify_participant
  AFTER UPDATE OF status ON public.bookings
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.handle_booking_status_notification();

