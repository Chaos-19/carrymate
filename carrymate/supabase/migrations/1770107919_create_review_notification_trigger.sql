-- Migration: create_review_notification_trigger
-- Created at: 1770107919

-- Create review_received notifications when a review is submitted.

CREATE OR REPLACE FUNCTION public.handle_review_received_notification()
RETURNS trigger AS $$
DECLARE
  review_body text;
BEGIN
  review_body := CASE
    WHEN NEW.comment IS NOT NULL AND btrim(NEW.comment) <> '' THEN
      'You received a ' || NEW.rating || '-star review: "' ||
      CASE
        WHEN char_length(NEW.comment) > 80 THEN left(NEW.comment, 80) || '...'
        ELSE NEW.comment
      END || '"'
    ELSE
      'You received a ' || NEW.rating || '-star review.'
  END;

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
    NEW.reviewee_id,
    'review_received',
    'New Review Received',
    review_body,
    jsonb_build_object(
      'booking_id', NEW.booking_id,
      'review_id', NEW.id,
      'reviewer_id', NEW.reviewer_id,
      'rating', NEW.rating
    ),
    false,
    NOW()
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_review_created_notify_reviewee ON public.reviews;
CREATE TRIGGER on_review_created_notify_reviewee
  AFTER INSERT ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_review_received_notification();

