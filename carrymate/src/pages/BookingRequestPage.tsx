import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Package, DollarSign, Weight, CheckCircle, Plane } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase, Trip, Profile, BookingInsert } from "../lib/supabase";
import { isTripExpired, validatePositiveNumber } from "../lib/validation";
import { Header } from "../components/Header";
import { GlassCard } from "../components/GlassCard";
import { GradientButton } from "../components/GradientButton";
import { Input } from "../components/Input";
import { TextArea } from "../components/TextArea";
import { Avatar } from "../components/Avatar";
import { StatusBadge } from "../components/StatusBadge";
import { LoadingScreen } from "../components/LoadingScreen";

export function BookingRequestPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [traveler, setTraveler] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [remainingWeight, setRemainingWeight] = useState<number | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [toastTimer, setToastTimer] = useState<ReturnType<
    typeof setTimeout
  > | null>(null);

  const [formData, setFormData] = useState({
    weight: "",
    description: "",
  });

  useEffect(() => {
    if (tripId) {
      fetchTripDetails();
    }
  }, [tripId]);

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

  useEffect(() => {
    if (remainingWeight !== null && remainingWeight <= 0) {
      const message = "No remaining weight is available for this trip";
      setError(message);
      showToast(message, "error");
    }
  }, [remainingWeight]);

  const fetchTripDetails = async () => {
    if (!tripId) return;
    setLoading(true);

    try {
      const { data: tripData } = await supabase
        .from("trips")
        .select("*")
        .eq("id", tripId)
        .maybeSingle();

      if (!tripData) {
        navigate("/search");
        return;
      }

      if (tripData.status !== "active" || isTripExpired(tripData.departure_date)) {
        navigate(`/trip/${tripData.id}`);
        return;
      }

      setTrip(tripData);

      const { data: remainingFromDb, error: remainingError } = await supabase.rpc(
        "get_trip_remaining_weight",
        { p_trip_id: tripData.id },
      );
      if (remainingError) {
        console.error("Error fetching remaining weight:", remainingError);
        setRemainingWeight(tripData.available_weight);
      } else if (typeof remainingFromDb === "number") {
        setRemainingWeight(remainingFromDb);
      } else {
        setRemainingWeight(tripData.available_weight);
      }

      const { data: travelerData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", tripData.traveler_id)
        .maybeSingle();

      setTraveler(travelerData);
    } catch (err) {
      console.error("Error fetching trip:", err);
    } finally {
      setLoading(false);
    }
  };

  const calculateTotal = () => {
    if (!trip || !formData.weight) return 0;
    return parseFloat(formData.weight) * trip.price_per_kg;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!user || !trip) return;

    // Self-booking prevention
    if (user.id === trip.traveler_id) {
      const message = "You cannot book your own trip";
      setError(message);
      showToast(message, "error");
      return;
    }

    if (trip.status !== "active" || isTripExpired(trip.departure_date)) {
      const message = "This trip is no longer available for booking";
      setError(message);
      showToast(message, "error");
      return;
    }

    const maxWeight = remainingWeight ?? trip.available_weight;
    if (maxWeight <= 0) {
      const message = "No remaining weight is available for this trip";
      setError(message);
      showToast(message, "error");
      return;
    }
    const weightErr = validatePositiveNumber(formData.weight, "Weight", {
      min: 0.5,
      max: maxWeight,
      maxDecimals: 1,
    });
    if (weightErr) {
      setError(weightErr);
      showToast(weightErr, "error");
      return;
    }
    const weight = parseFloat(formData.weight);
    if (weight > maxWeight) {
      const message = `Maximum available weight is ${maxWeight}kg`;
      setError(message);
      showToast(message, "error");
      return;
    }

    setSubmitting(true);

    try {
      const { data: existingBooking, error: existingBookingError } = await supabase
        .from("bookings")
        .select("id")
        .eq("trip_id", trip.id)
        .eq("sender_id", user.id)
        .in("status", ["pending", "accepted"])
        .maybeSingle();

      if (existingBookingError) throw existingBookingError;
      if (existingBooking) {
        const message = "You already have an open booking request for this trip";
        setError(message);
        showToast(message, "error");
        setSubmitting(false);
        return;
      }

      const bookingData: BookingInsert = {
        trip_id: trip.id,
        sender_id: user.id,
        traveler_id: trip.traveler_id,
        weight_requested: weight,
        total_price: calculateTotal(),
        item_description: formData.description || null,
        status: "pending",
      };

      const { data: newBooking, error: bookingError } = await supabase
        .from("bookings")
        .insert(bookingData)
        .select("id, trip_id, sender_id, traveler_id, weight_requested")
        .single();

      if (bookingError) throw bookingError;

      // Send initial message
      if (newBooking) {
        const { error: messageError } = await supabase.from("messages").insert({
          booking_id: newBooking.id,
          sender_id: user.id,
          receiver_id: trip.traveler_id,
          content: `Hi! I'd like to send a ${weight}kg package on your ${trip.origin_code} to ${trip.destination_code} trip.${
            formData.description ? ` Item: ${formData.description}` : ""
          }`,
        });

        if (messageError) {
          console.error("Error sending initial message:", messageError);
        }

        // Booking request notifications are created server-side by DB trigger.
      }

      setSuccess(true);
    } catch (err: any) {
      console.error("Error creating booking:", err);
      const message = err?.code === "23505"
        ? "You already have an open booking request for this trip"
        : err?.message === "Requested weight exceeds remaining capacity." && err?.details
          ? err.details
          : err?.message || "Failed to send request";
      setError(message);
      showToast(message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  if (!trip || !traveler) {
    return null;
  }

  if (success) {
    return (
      <div className="min-h-screen">
        <Header title="Request Sent" />
        <div className="p-4 flex flex-col items-center justify-center min-h-[60vh]">
          <div className="w-20 h-20 rounded-full bg-accent-teal-bg flex items-center justify-center mb-6">
            <CheckCircle className="w-10 h-10 text-accent-teal-light" />
          </div>
          <h2 className="text-xl font-semibold text-text-primary mb-2">
            Request Sent!
          </h2>
          <p className="text-text-secondary text-center mb-6 max-w-xs">
            Your booking request has been sent to {traveler.full_name}. You'll
            be notified when they respond.
          </p>
          <div className="flex gap-3 w-full max-w-xs">
            <GradientButton
              variant="secondary"
              onClick={() => navigate("/search")}
              fullWidth
            >
              Find More
            </GradientButton>
            <GradientButton onClick={() => navigate("/chat")} fullWidth>
              View Messages
            </GradientButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <Header title="Book Trip" showBack />

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* Trip Summary */}
        <GlassCard heavy>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Plane className="w-5 h-5 text-accent-teal" />
              <span className="font-semibold text-text-primary">
                {trip.origin_code} to {trip.destination_code}
              </span>
            </div>
            <span className="text-sm text-text-secondary">
              {new Date(trip.departure_date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Avatar
              src={traveler.avatar_url}
              name={traveler.full_name}
              size="md"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-text-primary">
                  {traveler.full_name}
                </span>
                {traveler.is_verified && (
                  <StatusBadge type="verified" size="sm" />
                )}
              </div>
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <span>${trip.price_per_kg}/kg</span>
                <span>|</span>
                <span>Max {remainingWeight ?? trip.available_weight}kg</span>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Booking Form */}
        <GlassCard>
          <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
            <Package className="w-5 h-5 text-accent-purple" />
            Package Details
          </h3>
          <div className="space-y-4">
            <Input
              type="number"
              label="Weight (kg)"
              placeholder="Enter package weight"
              value={formData.weight}
              min="0.5"
              step="0.1"
              max={(remainingWeight ?? trip.available_weight).toString()}
              onChange={(e) =>
                setFormData({ ...formData, weight: e.target.value })
              }
              icon={<Weight className="w-5 h-5 bg-white" />}
              error={error.toLowerCase().includes("weight") ? error : undefined}
              required
            />
            <TextArea
              label="Item Description (optional)"
              placeholder="Describe what you're sending..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
          </div>
        </GlassCard>

        {/* Price Summary */}
        <GlassCard>
          <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-accent-teal" />
            Price Summary
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Price per kg</span>
              <span className="text-text-primary">${trip.price_per_kg}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Weight</span>
              <span className="text-text-primary">
                {formData.weight || 0} kg
              </span>
            </div>
            <div className="h-px bg-border-subtle my-2" />
            <div className="flex justify-between">
              <span className="font-semibold text-text-primary">Total</span>
              <span className="font-bold text-xl gradient-text">
                ${calculateTotal().toFixed(2)}
              </span>
            </div>
          </div>
        </GlassCard>

        {error && (
          <div className="p-3 rounded-md bg-red-500/20 border border-red-500/30">
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        <GradientButton
          type="submit"
          fullWidth
          loading={submitting}
          disabled={(remainingWeight ?? trip.available_weight) <= 0}
        >
          Send Booking Request
        </GradientButton>

        <p className="text-xs text-text-tertiary text-center">
          The traveler will review your request and respond. Payment is made
          directly between parties.
        </p>
      </form>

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

