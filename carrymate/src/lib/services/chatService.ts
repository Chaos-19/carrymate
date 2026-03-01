import {
  supabase,
  Message,
  MessageInsert,
  Review,
  ReviewInsert,
} from "../supabase";

export async function getMessagesForBooking(
  bookingId: string,
  ascending: boolean = true,
) {
  return supabase
    .from("messages")
    .select("*")
    .eq("booking_id", bookingId)
    .order("created_at", { ascending });
}

export async function getMessagesForBookingIds(
  bookingIds: string[],
  ascending: boolean = true,
) {
  if (bookingIds.length === 0) {
    return { data: [] as Message[], error: null as Error | null };
  }

  return supabase
    .from("messages")
    .select("*")
    .in("booking_id", bookingIds)
    .order("created_at", { ascending });
}

export async function getUnreadMessagesForBookingIds(
  bookingIds: string[],
  receiverId: string,
) {
  if (bookingIds.length === 0) {
    return { data: [] as Pick<Message, "booking_id">[], error: null as Error | null };
  }

  return supabase
    .from("messages")
    .select("booking_id")
    .in("booking_id", bookingIds)
    .eq("receiver_id", receiverId)
    .eq("is_read", false);
}

export async function countReadMessagesForBookingReceiver(
  bookingId: string,
  receiverId: string,
) {
  return supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("booking_id", bookingId)
    .eq("receiver_id", receiverId)
    .eq("is_read", true);
}

export async function markBookingMessagesRead(
  bookingId: string,
  receiverId: string,
) {
  return supabase
    .from("messages")
    .update({ is_read: true })
    .eq("booking_id", bookingId)
    .eq("receiver_id", receiverId)
    .eq("is_read", false);
}

export async function markMessageReadById(messageId: string) {
  return supabase.from("messages").update({ is_read: true }).eq("id", messageId);
}

export async function sendMessage(messageData: MessageInsert) {
  return supabase.from("messages").insert(messageData);
}

export async function getReviewsForReviewee(revieweeId: string, limit?: number) {
  let query = supabase
    .from("reviews")
    .select("*")
    .eq("reviewee_id", revieweeId)
    .order("created_at", { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  return query;
}

export async function hasBookingReviewByUser(
  bookingId: string,
  reviewerId: string,
) {
  return supabase
    .from("reviews")
    .select("id")
    .eq("booking_id", bookingId)
    .eq("reviewer_id", reviewerId)
    .maybeSingle();
}

export async function createReview(reviewData: ReviewInsert) {
  return supabase.from("reviews").insert(reviewData);
}

export function subscribeToMessages(
  channelName: string,
  onInsert: (message: Message) => void,
) {
  const subscription = supabase
    .channel(channelName)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
      },
      (payload: any) => {
        onInsert(payload.new as Message);
      },
    )
    .subscribe();

  return () => {
    subscription.unsubscribe();
  };
}

export function subscribeToBookingMessages(
  bookingId: string,
  onInsert: (message: Message) => void,
) {
  const subscription = supabase
    .channel(`messages-${bookingId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `booking_id=eq.${bookingId}`,
      },
      (payload: any) => {
        onInsert(payload.new as Message);
      },
    )
    .subscribe();

  return () => {
    subscription.unsubscribe();
  };
}

export type ReviewWithReviewer = Review & {
  reviewer?: { id: string; full_name: string | null; avatar_url: string | null };
};
