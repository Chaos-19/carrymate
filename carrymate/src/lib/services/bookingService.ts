import { supabase, Booking, BookingInsert } from "../supabase";

export async function getBookingById(bookingId: string) {
  return supabase.from("bookings").select("*").eq("id", bookingId).maybeSingle();
}

export async function getBookingsForChatList(userId: string) {
  return supabase
    .from("bookings")
    .select("*")
    .or(`sender_id.eq.${userId},traveler_id.eq.${userId}`)
    .order("updated_at", { ascending: false });
}

export async function getSenderBookings(userId: string) {
  return supabase
    .from("bookings")
    .select("*")
    .eq("sender_id", userId)
    .order("created_at", { ascending: false });
}

export async function getSenderHomeActiveBookings(userId: string) {
  return supabase
    .from("bookings")
    .select("*")
    .eq("sender_id", userId)
    .in("status", ["pending", "accepted"])
    .order("created_at", { ascending: false })
    .limit(3);
}

export async function getBookingsForTripIds(tripIds: string[]) {
  if (tripIds.length === 0) {
    return { data: [] as Booking[], error: null as Error | null };
  }

  return supabase
    .from("bookings")
    .select("*")
    .in("trip_id", tripIds)
    .order("created_at", { ascending: false });
}

export async function findOpenBookingForTripBySender(
  tripId: string,
  senderId: string,
) {
  return supabase
    .from("bookings")
    .select("id")
    .eq("trip_id", tripId)
    .eq("sender_id", senderId)
    .in("status", ["pending", "accepted"])
    .maybeSingle();
}

export async function createBooking(bookingData: BookingInsert) {
  return supabase
    .from("bookings")
    .insert(bookingData)
    .select("id, trip_id, sender_id, traveler_id, weight_requested")
    .single();
}

export async function updateBookingStatus(bookingId: string, status: string) {
  return supabase.from("bookings").update({ status }).eq("id", bookingId);
}

export async function updateBookingStatusForTraveler(
  bookingId: string,
  travelerId: string,
  status: string,
) {
  return supabase
    .from("bookings")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId)
    .eq("traveler_id", travelerId);
}

export async function updateBookingStatusWithTimestamp(
  bookingId: string,
  status: string,
) {
  return supabase
    .from("bookings")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId);
}

