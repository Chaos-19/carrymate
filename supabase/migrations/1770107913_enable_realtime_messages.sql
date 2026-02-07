-- Migration: enable_realtime_messages
-- Created at: 1770107913

-- Enable realtime for messages table
ALTER PUBLICATION supabase_realtime ADD TABLE messages;;