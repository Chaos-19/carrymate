import { backendClient, backendProvider } from "./backend";
import type { AuthSession, AuthUser } from "./backend";
import type { Database } from "../types/database";

// Backwards-compatible export used across existing pages/hooks.
// Under the hood this is now resolved through the selected backend adapter.
export const supabase = backendClient;

export { backendProvider };
export type { AuthSession, AuthUser };

// Type exports for convenience
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Trip = Database["public"]["Tables"]["trips"]["Row"];
export type Booking = Database["public"]["Tables"]["bookings"]["Row"];
export type Message = Database["public"]["Tables"]["messages"]["Row"];
export type Review = Database["public"]["Tables"]["reviews"]["Row"];
export type Notification = Database["public"]["Tables"]["notifications"]["Row"];

export type TripInsert = Database["public"]["Tables"]["trips"]["Insert"];
export type BookingInsert = Database["public"]["Tables"]["bookings"]["Insert"];
export type MessageInsert = Database["public"]["Tables"]["messages"]["Insert"];
export type ReviewInsert = Database["public"]["Tables"]["reviews"]["Insert"];
export type NotificationInsert =
  Database["public"]["Tables"]["notifications"]["Insert"];
