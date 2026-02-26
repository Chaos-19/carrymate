-- Migration: create_new_message_notification_trigger
-- Created at: 1770107918

-- Create notifications for new user messages.
-- System messages and self-messages are ignored.

CREATE OR REPLACE FUNCTION public.handle_new_message_notification()
RETURNS trigger AS $$
DECLARE
  message_preview text;
BEGIN
  IF NEW.sender_id = NEW.receiver_id THEN
    RETURN NEW;
  END IF;

  IF NEW.content IS NULL OR btrim(NEW.content) = '' THEN
    RETURN NEW;
  END IF;

  IF NEW.content LIKE '[System]%' THEN
    RETURN NEW;
  END IF;

  message_preview := CASE
    WHEN char_length(NEW.content) > 80 THEN left(NEW.content, 80) || '...'
    ELSE NEW.content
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
    NEW.receiver_id,
    'new_message',
    'New Message',
    message_preview,
    jsonb_build_object(
      'booking_id', NEW.booking_id,
      'message_id', NEW.id,
      'sender_id', NEW.sender_id
    ),
    false,
    NOW()
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_message_created_notify_receiver ON public.messages;
CREATE TRIGGER on_message_created_notify_receiver
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_message_notification();

