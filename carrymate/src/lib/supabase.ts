import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://gbijjmznktygebnfzbwk.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdiaWpqbXpua3R5Z2VibmZ6YndrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxMDIzNzUsImV4cCI6MjA4NTY3ODM3NX0.UcsxC5IeqFKLXQc2fAT0KEMz9QGBoW2s5EgcW5s9Kec';

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Type exports for convenience
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Trip = Database['public']['Tables']['trips']['Row'];
export type Booking = Database['public']['Tables']['bookings']['Row'];
export type Message = Database['public']['Tables']['messages']['Row'];
export type Review = Database['public']['Tables']['reviews']['Row'];
export type Notification = Database['public']['Tables']['notifications']['Row'];

export type TripInsert = Database['public']['Tables']['trips']['Insert'];
export type BookingInsert = Database['public']['Tables']['bookings']['Insert'];
export type MessageInsert = Database['public']['Tables']['messages']['Insert'];
export type ReviewInsert = Database['public']['Tables']['reviews']['Insert'];
export type NotificationInsert = Database['public']['Tables']['notifications']['Insert'];

