import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Briefcase,
  Trash2,
  Users,
  ChevronDown,
  ChevronUp,
  MessageCircle,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase, Trip, Booking, Profile } from "../lib/supabase";
import { Header } from "../components/Header";
import { isTripExpired } from "../lib/validation";
import { GlassCard } from '../components/GlassCard';
import { GradientButton } from '../components/GradientButton';
import { TripCard } from '../components/TripCard';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingScreen';
import { EmptyState } from '../components/EmptyState';
import { Avatar } from "../components/Avatar";

type SenderSummary = Pick<
  Profile,
  "id" | "full_name" | "avatar_url" | "is_verified"
>;

interface BookingWithSender extends Booking {
  sender: SenderSummary | null;
}

interface TripWithBookings extends Trip {
  bookings: BookingWithSender[];
}

export function MyTripsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [trips, setTrips] = useState<TripWithBookings[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "expired" | "completed">("all");
  const [expandedTripId, setExpandedTripId] = useState<string | null>(null);
  const [actionLoadingBookingId, setActionLoadingBookingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [toastTimer, setToastTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const fetchTrips = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data: tripsData, error } = await supabase
        .from("trips")
        .select("*")
        .eq("traveler_id", user.id)
        .order("departure_date", { ascending: false });

      if (error) throw error;

      if (tripsData && tripsData.length > 0) {
        const tripIds = tripsData.map((trip) => trip.id);
        const { data: bookings, error: bookingsError } = await supabase
          .from("bookings")
          .select("*")
          .in("trip_id", tripIds)
          .order("created_at", { ascending: false });

        if (bookingsError) throw bookingsError;

        const senderIds = [
          ...new Set((bookings || []).map((booking) => booking.sender_id)),
        ];

        const { data: senders, error: sendersError } =
          senderIds.length > 0
            ? await supabase
                .from("profiles")
                .select("id, full_name, avatar_url, is_verified")
                .in("id", senderIds)
            : { data: [], error: null };

        if (sendersError) throw sendersError;

        const senderById = new Map((senders || []).map((sender) => [sender.id, sender]));
        const bookingsWithSender: BookingWithSender[] = (bookings || []).map(
          (booking) => ({
            ...booking,
            sender: senderById.get(booking.sender_id) || null,
          }),
        );

        const statusOrder: Record<string, number> = {
          pending: 0,
          accepted: 1,
          completed: 2,
          rejected: 3,
          cancelled: 4,
        };

        const tripsWithBookings: TripWithBookings[] = tripsData.map((trip) => {
          const tripBookings = bookingsWithSender
            .filter((booking) => booking.trip_id === trip.id)
            .sort((a, b) => {
              const aOrder = statusOrder[a.status || ""] ?? 99;
              const bOrder = statusOrder[b.status || ""] ?? 99;
              if (aOrder !== bOrder) return aOrder - bOrder;
              const aTime = new Date(a.created_at || 0).getTime();
              const bTime = new Date(b.created_at || 0).getTime();
              return bTime - aTime;
            });

          return {
            ...trip,
            bookings: tripBookings,
          };
        });

        setTrips(tripsWithBookings);
      } else {
        setTrips([]);
        setExpandedTripId(null);
      }
    } catch (error) {
      console.error('Error fetching trips:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchTrips();
    }
  }, [user, fetchTrips]);

  useEffect(() => {
    return () => {
      if (toastTimer) {
        clearTimeout(toastTimer);
      }
    };
  }, [toastTimer]);

  const showToast = (message: string, type: "success" | "error") => {
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    setToast({ message, type });
    const timer = setTimeout(() => setToast(null), 3000);
    setToastTimer(timer);
  };

  const handleCancel = async (tripId: string) => {
    if (!confirm('Are you sure you want to cancel this trip?')) return;

    try {
      const { error } = await supabase
        .from('trips')
        .update({ status: 'cancelled' })
        .eq('id', tripId);

      if (error) throw error;
      // Booking cancellations + notifications are handled server-side by DB triggers.

      setTrips(
        trips.map((trip) =>
          trip.id === tripId ? { ...trip, status: "cancelled" } : trip,
        ),
      );
    } catch (error) {
      console.error('Error cancelling trip:', error);
    }
  };

  const handleBookingDecision = async (
    booking: BookingWithSender,
    nextStatus: "accepted" | "rejected",
  ) => {
    setActionLoadingBookingId(booking.id);
    try {
      const { error } = await supabase
        .from("bookings")
        .update({
          status: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", booking.id)
        .eq("traveler_id", user?.id || "");

      if (error) throw error;

      await supabase.from("messages").insert({
        booking_id: booking.id,
        sender_id: booking.traveler_id,
        receiver_id: booking.sender_id,
        content:
          nextStatus === "accepted"
            ? "[System] Booking request accepted"
            : "[System] Booking request declined",
      });

      setTrips((prev) =>
        prev.map((trip) =>
          trip.id !== booking.trip_id
            ? trip
            : {
                ...trip,
                bookings: trip.bookings.map((b) =>
                  b.id === booking.id ? { ...b, status: nextStatus } : b,
                ),
              },
        ),
      );
      showToast(
        nextStatus === "accepted" ? "Request accepted." : "Request declined.",
        "success",
      );
    } catch (error) {
      console.error("Error updating booking decision:", error);
      showToast("Could not update request status. Please try again.", "error");
    } finally {
      setActionLoadingBookingId(null);
    }
  };

  const filteredTrips = trips.filter((trip) => {
    const expired = trip.status === "active" && isTripExpired(trip.departure_date);
    if (filter === "active") return trip.status === "active" && !expired;
    if (filter === "expired") return expired;
    if (filter === "completed") return trip.status === "completed";
    return true;
  });

  const isExpiredActiveTrip = (trip: TripWithBookings) => {
    return trip.status === "active" && isTripExpired(trip.departure_date);
  };

  const getPendingBookings = (trip: TripWithBookings) => {
    return trip.bookings.filter((booking) => booking.status === "pending");
  };

  const getAcceptedBookings = (trip: TripWithBookings) => {
    return trip.bookings.filter((booking) => booking.status === "accepted");
  };

  const getAcceptedPeopleCount = (trip: TripWithBookings) => {
    return new Set(
      getAcceptedBookings(trip).map((booking) => booking.sender_id),
    ).size;
  };

  const getActiveRequestCount = (trip: TripWithBookings) => {
    return getPendingBookings(trip).length + getAcceptedBookings(trip).length;
  };

  const getRequesterName = (booking: BookingWithSender) => {
    return booking.sender?.full_name || "Sender";
  };

  const formatBookingDate = (createdAt: string | null) => {
    if (!createdAt) return "Unknown date";
    return new Date(createdAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const renderBookingList = (
    trip: TripWithBookings,
    status: "pending" | "accepted",
    heading: string,
  ) => {
    const bookings = trip.bookings.filter((booking) => booking.status === status);
    if (bookings.length === 0) return null;

    return (
      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
          {heading} ({bookings.length})
        </p>
        {bookings.map((booking) => (
          <div key={booking.id} className="rounded-lg bg-background-glass px-3 py-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Avatar
                  src={booking.sender?.avatar_url || null}
                  name={getRequesterName(booking)}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">
                    {getRequesterName(booking)}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {booking.weight_requested}kg - {formatBookingDate(booking.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge type={booking.status as any} size="sm" />
                <button
                  onClick={() => navigate(`/chat/${booking.id}`)}
                  className="w-9 h-9 rounded-md bg-accent-purple/20 flex items-center justify-center hover:bg-accent-purple/30 transition-colors"
                  title="Open chat"
                  aria-label={`Open chat with ${getRequesterName(booking)}`}
                >
                  <MessageCircle className="w-4 h-4 text-accent-purple-light" />
                </button>
              </div>
            </div>
            {status === "pending" && (
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => handleBookingDecision(booking, "rejected")}
                  disabled={actionLoadingBookingId === booking.id}
                  className="flex-1 px-3 py-1.5 rounded-md bg-red-500/20 text-red-300 text-xs font-medium hover:bg-red-500/30 disabled:opacity-50"
                >
                  Decline
                </button>
                <button
                  onClick={() => handleBookingDecision(booking, "accepted")}
                  disabled={actionLoadingBookingId === booking.id}
                  className="flex-1 px-3 py-1.5 rounded-md bg-accent-teal/20 text-accent-teal-light text-xs font-medium hover:bg-accent-teal/30 disabled:opacity-50"
                >
                  Accept
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      <Header title="My Trips" showBack />

      <div className="p-4 space-y-4">
        {/* Filter Tabs */}
        <div className="flex gap-2">
          {(["all", "active", "expired", "completed"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                filter === f
                  ? 'bg-accent-purple text-white'
                  : 'bg-background-glass text-text-secondary hover:text-text-primary'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Trips List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : filteredTrips.length > 0 ? (
          <div className="space-y-3">
            {filteredTrips.map((trip) => (
              <GlassCard key={trip.id}>
                <TripCard trip={trip} showTraveler={false} />
                
                {/* Booking Info */}
                <div className="mt-3 pt-3 border-t border-border-subtle">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Users className="w-4 h-4 text-text-tertiary" />
                      <span className="text-sm text-text-secondary">
                        {getAcceptedPeopleCount(trip)} accepted
                        {getAcceptedPeopleCount(trip) !== 1 ? " senders" : " sender"}
                      </span>
                      {getPendingBookings(trip).length > 0 && (
                        <span className="bg-amber-500/20 text-amber-400 text-xs px-2 py-0.5 rounded-full">
                          {getPendingBookings(trip).length} pending
                        </span>
                      )}
                      {trip.bookings.length > 0 && (
                        <span className="text-xs text-text-tertiary">
                          {trip.bookings.length} total requests
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {isExpiredActiveTrip(trip) && (
                        <StatusBadge type="expired" size="sm" />
                      )}
                      <StatusBadge type={trip.status as any} size="sm" />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                {trip.status === "active" && (
                  <div className="flex gap-2 mt-3">
                    {getActiveRequestCount(trip) > 0 && (
                      <GradientButton
                        variant="secondary"
                        className="flex-1"
                        onClick={() =>
                          setExpandedTripId(
                            expandedTripId === trip.id ? null : trip.id,
                          )
                        }
                      >
                        {expandedTripId === trip.id ? (
                          <>
                            <ChevronUp className="w-4 h-4" /> Hide Requests
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" /> View Requests (
                            {getActiveRequestCount(trip)})
                          </>
                        )}
                      </GradientButton>
                    )}
                    <button
                      onClick={() => handleCancel(trip.id)}
                      className="w-10 h-10 rounded-md bg-red-500/20 flex items-center justify-center hover:bg-red-500/30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                )}

                {expandedTripId === trip.id && (
                  <div className="mt-3 pt-3 border-t border-border-subtle space-y-3">
                    {renderBookingList(trip, "pending", "Pending Requests")}
                    {renderBookingList(trip, "accepted", "Accepted Requests")}
                    {getActiveRequestCount(trip) === 0 && (
                      <p className="text-sm text-text-secondary">
                        No pending or accepted requests for this trip.
                      </p>
                    )}
                  </div>
                )}
              </GlassCard>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Briefcase className="w-8 h-8 text-text-tertiary" />}
            title="No trips found"
            description={
              filter === 'all'
                ? "Post your first trip to start earning"
                : `No ${filter} trips`
            }
            action={
              filter === "all" ? (
                <GradientButton onClick={() => navigate("/post")}>
                  <Plus className="w-5 h-5" /> Post Trip
                </GradientButton>
              ) : undefined
            }
          />
        )}
      </div>
      {toast && (
        <div className="fixed left-0 right-0 bottom-24 px-4 z-50" aria-live="polite">
          <div
            className={`max-w-md mx-auto px-4 py-3 rounded-lg shadow-lg border ${
              toast.type === "success"
                ? "bg-accent-teal/20 border-accent-teal/30 text-accent-teal-light"
                : "bg-red-500/20 border-red-500/30 text-red-300"
            }`}
          >
            <p className="text-sm font-medium">{toast.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}
