import {
  supabase,
  Notification,
  NotificationInsert,
  Booking,
  Trip,
  Profile,
} from "../supabase";

type BookingFallbackProjection = Pick<
  Booking,
  "id" | "trip_id" | "sender_id" | "weight_requested" | "created_at"
>;

type TripFallbackProjection = Pick<Trip, "id" | "origin_code" | "destination_code">;
type SenderFallbackProjection = Pick<Profile, "id" | "full_name">;

export async function listNotificationsForUser(userId: string) {
  return supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
}

export async function listPendingBookingRequestsForTraveler(userId: string) {
  return supabase
    .from("bookings")
    .select("id, trip_id, sender_id, weight_requested, created_at")
    .eq("traveler_id", userId)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(50);
}

export async function listTripsForNotificationFallback(tripIds: string[]) {
  if (tripIds.length === 0) {
    return { data: [] as TripFallbackProjection[], error: null as Error | null };
  }

  return supabase
    .from("trips")
    .select("id, origin_code, destination_code")
    .in("id", tripIds);
}

export async function listSendersForNotificationFallback(senderIds: string[]) {
  if (senderIds.length === 0) {
    return { data: [] as SenderFallbackProjection[], error: null as Error | null };
  }

  return supabase.from("profiles").select("id, full_name").in("id", senderIds);
}

export function subscribeToUserNotifications(
  userId: string,
  onInsert: (notification: Notification) => void,
  onUpdate: (notification: Notification) => void,
) {
  const channel = supabase
    .channel(`notifications-${userId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${userId}`,
      },
      (payload: any) => {
        onInsert(payload.new as Notification);
      },
    )
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${userId}`,
      },
      (payload: any) => {
        onUpdate(payload.new as Notification);
      },
    )
    .subscribe();

  return () => {
    channel.unsubscribe();
  };
}

export async function markNotificationRead(notificationId: string, userId: string) {
  return supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", userId);
}

export async function markAllNotificationsRead(userId: string) {
  return supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", userId)
    .eq("is_read", false);
}

export async function createNotificationRecord(
  notification: Omit<NotificationInsert, "id" | "created_at" | "is_read">,
) {
  return supabase.from("notifications").insert({ ...notification });
}

export type {
  BookingFallbackProjection,
  TripFallbackProjection,
  SenderFallbackProjection,
};

