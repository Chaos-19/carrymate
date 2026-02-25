import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Send, Plane, CheckCircle, X, Star, AlertTriangle } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import {
  supabase,
  Booking,
  Profile,
  Trip,
  Message,
  MessageInsert,
  ReviewInsert,
} from "../lib/supabase";
import { createNotification } from "../hooks/useNotifications";
import { Header } from "../components/Header";
import { GlassCard } from "../components/GlassCard";
import { GradientButton } from "../components/GradientButton";
import { Avatar } from "../components/Avatar";
import { StatusBadge } from "../components/StatusBadge";
import { StarRating } from "../components/StarRating";
import { TextArea } from "../components/TextArea";
import { LoadingScreen, LoadingSpinner } from "../components/LoadingScreen";

export function ChatDetailPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [booking, setBooking] = useState<Booking | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [otherUser, setOtherUser] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  useEffect(() => {
    if (bookingId && user) {
      fetchChatData();
      const cleanup = setupRealtimeSubscription();
      return cleanup;
    }
  }, [bookingId, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchChatData = async () => {
    if (!bookingId || !user) return;
    setLoading(true);

    try {
      // Fetch booking
      const { data: bookingData, error: bookingError } = await supabase
        .from("bookings")
        .select("*")
        .eq("id", bookingId)
        .maybeSingle();

      if (bookingError || !bookingData) {
        setError("Booking not found");
        setLoading(false);
        return;
      }

      // Verify user is part of this booking
      if (
        bookingData.sender_id !== user.id &&
        bookingData.traveler_id !== user.id
      ) {
        setError("You do not have permission to view this booking");
        setLoading(false);
        return;
      }

      setBooking(bookingData);

      // Fetch trip
      const { data: tripData } = await supabase
        .from("trips")
        .select("*")
        .eq("id", bookingData.trip_id)
        .maybeSingle();

      setTrip(tripData);

      // Fetch other user
      const otherUserId =
        bookingData.sender_id === user.id
          ? bookingData.traveler_id
          : bookingData.sender_id;

      const { data: userData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", otherUserId)
        .maybeSingle();

      setOtherUser(userData);

      // Fetch messages
      const { data: messagesData } = await supabase
        .from("messages")
        .select("*")
        .eq("booking_id", bookingId)
        .order("created_at", { ascending: true });

      setMessages(messagesData || []);

      // Mark messages as read
      await supabase
        .from("messages")
        .update({ is_read: true })
        .eq("booking_id", bookingId)
        .eq("receiver_id", user.id)
        .eq("is_read", false);

      // Check if user has already reviewed
      const { data: existingReview } = await supabase
        .from("reviews")
        .select("id")
        .eq("booking_id", bookingId)
        .eq("reviewer_id", user.id)
        .maybeSingle();

      setHasReviewed(!!existingReview);
    } catch (error) {
      console.error("Error fetching chat data:", error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    if (!bookingId) return () => {};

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
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => [...prev, newMsg]);

          // Mark as read if received
          if (newMsg.receiver_id === user?.id) {
            supabase
              .from("messages")
              .update({ is_read: true })
              .eq("id", newMsg.id);
          }
        },
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !booking || !user || !otherUser) return;

    setSending(true);
    const messageData: MessageInsert = {
      booking_id: booking.id,
      sender_id: user.id,
      receiver_id: otherUser.id,
      content: newMessage.trim(),
    };

    try {
      const { error } = await supabase.from("messages").insert(messageData);
      if (error) throw error;
      setNewMessage("");

      // Notify the other user about the new message
      await createNotification({
        user_id: otherUser.id,
        type: 'new_message',
        title: 'New Message',
        body: newMessage.trim().length > 80
          ? newMessage.trim().substring(0, 80) + '...'
          : newMessage.trim(),
        data: { booking_id: booking.id },
      });
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setSending(false);
    }
  };

  const handleBookingAction = async (
    action: "accept" | "reject" | "complete" | "cancel",
  ) => {
    if (!booking) return;

    const statusMap = {
      accept: "accepted",
      reject: "rejected",
      complete: "completed",
      cancel: "cancelled",
    };

    try {
      const { error } = await supabase
        .from("bookings")
        .update({
          status: statusMap[action],
          updated_at: new Date().toISOString(),
        })
        .eq("id", booking.id);

      if (error) throw error;

      setBooking({ ...booking, status: statusMap[action] });

      // Send system message
      const actionMessages = {
        accept: "Booking request accepted",
        reject: "Booking request declined",
        complete: "Delivery completed",
        cancel: "Booking cancelled",
      };

      await supabase.from("messages").insert({
        booking_id: booking.id,
        sender_id: user!.id,
        receiver_id: otherUser!.id,
        content: `[System] ${actionMessages[action]}`,
      });

      // Send notification to the other user
      const notificationTitles: Record<string, string> = {
        accept: 'Booking Accepted',
        reject: 'Booking Declined',
        complete: 'Delivery Completed',
        cancel: 'Booking Cancelled',
      };

      const notificationBodies: Record<string, string> = {
        accept: `Your booking request has been accepted! You can now coordinate delivery details.`,
        reject: `Your booking request has been declined.`,
        complete: `The delivery has been marked as completed. Don't forget to leave a review!`,
        cancel: `A booking has been cancelled.`,
      };

      await createNotification({
        user_id: otherUser!.id,
        type: `booking_${statusMap[action]}` as any,
        title: notificationTitles[action],
        body: notificationBodies[action],
        data: { booking_id: booking.id, trip_id: trip?.id },
      });
    } catch (error) {
      console.error("Error updating booking:", error);
    }
  };

  const submitReview = async () => {
    if (!booking || !user || !otherUser) return;

    setSubmittingReview(true);
    try {
      const reviewData: ReviewInsert = {
        booking_id: booking.id,
        reviewer_id: user.id,
        reviewee_id: otherUser.id,
        rating: reviewRating,
        comment: reviewComment.trim() || null,
      };

      const { error } = await supabase.from("reviews").insert(reviewData);
      if (error) throw error;

      // Update reviewee's rating
      const { data: reviews } = await supabase
        .from("reviews")
        .select("rating")
        .eq("reviewee_id", otherUser.id);

      if (reviews && reviews.length > 0) {
        const avgRating =
          reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
        await supabase
          .from("profiles")
          .update({ rating: avgRating, total_reviews: reviews.length })
          .eq("id", otherUser.id);
      }

      setHasReviewed(true);
      setShowReviewModal(false);

      // Notify the reviewee about the review
      await createNotification({
        user_id: otherUser.id,
        type: 'review_received',
        title: 'New Review Received',
        body: `You received a ${reviewRating}-star review${reviewComment.trim() ? ': "' + reviewComment.trim().substring(0, 50) + '..."' : '.'}`,
        data: { booking_id: booking.id },
      });
    } catch (error) {
      console.error("Error submitting review:", error);
    } finally {
      setSubmittingReview(false);
    }
  };

  const isTraveler = booking?.traveler_id === user?.id;

  if (loading) {
    return <LoadingScreen />;
  }

  if (error || !booking || !trip || !otherUser) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header title="Chat" showBack />
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
            <AlertTriangle className="w-8 h-8 text-red-400" />
          </div>
          <h2 className="text-xl font-semibold text-text-primary mb-2">
            {error || "Something went wrong"}
          </h2>
          <p className="text-text-secondary text-center mb-6 max-w-xs">
            We couldn't load the chat details. The booking might have been cancelled or deleted.
          </p>
          <GradientButton onClick={() => navigate("/chat")} variant="secondary">
            Go Back
          </GradientButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <Header
        title={otherUser.full_name || "Chat"}
        showBack
        rightContent={
          <Avatar
            src={otherUser.avatar_url}
            name={otherUser.full_name}
            size="sm"
          />
        }
      />

      {/* Trip Info Banner */}
      <div className="glass-card mx-4 mt-2 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Plane className="w-4 h-4 text-accent-teal" />
            <span className="text-sm font-medium text-text-primary">
              {trip.origin_code} → {trip.destination_code}
            </span>
            <span className="text-xs text-text-secondary">
              {new Date(trip.departure_date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
          <StatusBadge type={booking.status as any} size="sm" />
        </div>
      </div>

      {/* Booking Actions */}
      {booking.status === "pending" && isTraveler && (
        <div className="flex gap-2 mx-4 mt-2">
          <GradientButton
            variant="secondary"
            onClick={() => handleBookingAction("reject")}
            className="flex-1"
          >
            <X className="w-4 h-4" /> Decline
          </GradientButton>
          <GradientButton
            onClick={() => handleBookingAction("accept")}
            className="flex-1"
          >
            <CheckCircle className="w-4 h-4" /> Accept
          </GradientButton>
        </div>
      )}

      {booking.status === "accepted" && (
        <div className="flex gap-2 mx-4 mt-2">
          {isTraveler && (
            <GradientButton
              onClick={() => handleBookingAction("complete")}
              fullWidth
            >
              <CheckCircle className="w-4 h-4" /> Mark as Delivered
            </GradientButton>
          )}
        </div>
      )}

      {booking.status === "completed" && !hasReviewed && (
        <div className="mx-4 mt-2">
          <GradientButton
            variant="secondary"
            onClick={() => setShowReviewModal(true)}
            fullWidth
          >
            <Star className="w-4 h-4" /> Leave a Review
          </GradientButton>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 pb-28 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-text-secondary text-sm">
              No messages yet. Start the conversation!
            </p>
          </div>
        ) : (
          messages.map((message) => {
            const isMe = message.sender_id === user?.id;
            const isSystem = message.content.startsWith("[System]");

            if (isSystem) {
              return (
                <div key={message.id} className="text-center">
                  <span className="text-xs text-text-tertiary bg-background-glass px-3 py-1 rounded-full">
                    {message.content.replace("[System] ", "")}
                  </span>
                </div>
              );
            }

            return (
              <div
                key={message.id}
                className={`flex ${isMe ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                    isMe
                      ? "gradient-button rounded-br-sm"
                      : "glass-card rounded-bl-sm"
                  }`}
                >
                  <p className="text-sm text-text-primary">{message.content}</p>
                  <p
                    className={`text-xs mt-1 ${isMe ? "text-white/70" : "text-text-tertiary"}`}
                  >
                    {new Date(message.created_at!).toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="fixed bottom-20 left-0 right-0 z-40 glass-card-heavy p-4 safe-bottom">
        <div className="max-w-3xl mx-auto pb-4">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Type a message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && !e.shiftKey && sendMessage()
              }
              className="input-glass flex-1"
            />
            <button
              onClick={sendMessage}
              disabled={!newMessage.trim() || sending}
              className="w-12 h-12 rounded-md gradient-button flex items-center justify-center disabled:opacity-50"
            >
              {sending ? (
                <LoadingSpinner size="sm" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowReviewModal(false)}
          />
          <GlassCard heavy className="relative w-full max-w-sm p-6">
            <h3 className="text-xl font-semibold text-text-primary mb-4">
              Rate {otherUser.full_name}
            </h3>
            <div className="flex justify-center mb-4">
              <StarRating
                rating={reviewRating}
                onChange={setReviewRating}
                size="lg"
              />
            </div>
            <TextArea
              placeholder="Write a review (optional)"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="mb-4"
            />
            <div className="flex gap-3">
              <GradientButton
                variant="secondary"
                onClick={() => setShowReviewModal(false)}
                fullWidth
              >
                Cancel
              </GradientButton>
              <GradientButton
                onClick={submitReview}
                loading={submittingReview}
                fullWidth
              >
                Submit
              </GradientButton>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
