import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Plus,
  MapPin,
  Calendar,
  ArrowRight,
  Briefcase,
  Package,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase, Trip, Booking, Profile } from "../lib/supabase";
import { useNotifications } from "../hooks/useNotifications";
import { GlassCard } from "../components/GlassCard";
import { GradientButton } from "../components/GradientButton";
import { ModeToggle } from "../components/ModeToggle";
import { Avatar } from "../components/Avatar";
import { StatusBadge } from "../components/StatusBadge";
import { TripCard } from "../components/TripCard";
import { LoadingSpinner } from "../components/LoadingScreen";
import { EmptyState } from "../components/EmptyState";
import { Key } from "react";

interface TripWithTraveler extends Trip {
  [x: string]: Key;
  traveler?: Profile | null;
}

export function HomePage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();
  const [mode, setMode] = useState<"sender" | "traveler">("sender");
  const [recentTrips, setRecentTrips] = useState<TripWithTraveler[]>([]);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [myTrips, setMyTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [user, mode]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);

    try {
      if (mode === "sender") {
        // Fetch recent available trips
        const { data: trips } = await supabase
          .from("trips")
          .select("*")
          .eq("status", "active")
          .neq("traveler_id", user.id)
          .gte("departure_date", new Date().toISOString().split("T")[0])
          .order("departure_date", { ascending: true })
          .limit(5);

        if (trips) {
          // Fetch traveler profiles
          const travelerIds = [...new Set(trips.map((t) => t.traveler_id))];
          const { data: profiles } = await supabase
            .from("profiles")
            .select("*")
            .in("id", travelerIds);

          const tripsWithTravelers = trips.map((trip) => ({
            ...trip,
            traveler: profiles?.find((p) => p.id === trip.traveler_id) || null,
          }));

          setRecentTrips(tripsWithTravelers);
        }

        // Fetch my bookings as sender
        const { data: bookings } = await supabase
          .from("bookings")
          .select("*")
          .eq("sender_id", user.id)
          .in("status", ["pending", "accepted"])
          .order("created_at", { ascending: false })
          .limit(3);

        setMyBookings(bookings || []);
      } else {
        // Fetch my trips as traveler
        const { data: trips } = await supabase
          .from("trips")
          .select("*")
          .eq("traveler_id", user.id)
          .eq("status", "active")
          .order("departure_date", { ascending: true })
          .limit(5);

        setMyTrips(trips || []);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="min-h-screen pt-3">
      {/* Header */}
      <header className="glass-card-heavy px-4 py-3 flex items-center justify-between sticky top-2.5 z-20 mx-1.5">
        <div className="flex items-center gap-3">
          <Avatar
            src={profile?.avatar_url}
            name={profile?.full_name}
            size="md"
          />
          <div>
            <p className="text-xs text-text-secondary">Welcome back</p>
            <h1 className="font-semibold text-text-primary">
              {profile?.full_name || "Traveler"}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold gradient-text">CarryMate</h2>
          <button
            onClick={() => navigate('/notifications')}
            className="w-10 h-10 rounded-full bg-background-glass flex items-center justify-center hover:bg-background-glass-heavy transition-colors relative"
          >
            <Bell className="w-5 h-5 text-text-secondary" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-accent-purple text-white text-[10px] font-bold flex items-center justify-center px-1 shadow-glow-purple">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <div className="p-4 space-y-6">
        {/* Mode Toggle */}
        <ModeToggle mode={mode} onChange={setMode} />

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          {mode === "sender" ? (
            <>
              <GlassCard
                className="flex flex-col items-center justify-center py-6 cursor-pointer hover:shadow-glow-purple transition-all"
                onClick={() => navigate("/search")}
              >
                <div className="w-12 h-12 rounded-full bg-accent-purple/20 flex items-center justify-center mb-3">
                  <Package className="w-6 h-6 text-accent-purple" />
                </div>
                <span className="font-medium text-text-primary">
                  Find Travelers
                </span>
                <span className="text-xs text-text-secondary mt-1">
                  Send your package
                </span>
              </GlassCard>
              <GlassCard
                className="flex flex-col items-center justify-center py-6 cursor-pointer hover:shadow-glow-purple transition-all"
                onClick={() => navigate("/my-bookings")}
              >
                <div className="w-12 h-12 rounded-full bg-accent-teal/20 flex items-center justify-center mb-3">
                  <Calendar className="w-6 h-6 text-accent-teal" />
                </div>
                <span className="font-medium text-text-primary">
                  My Bookings
                </span>
                <span className="text-xs text-text-secondary mt-1">
                  Track requests
                </span>
              </GlassCard>
            </>
          ) : (
            <>
              <GlassCard
                className="flex flex-col items-center justify-center py-6 cursor-pointer hover:shadow-glow-purple transition-all"
                onClick={() => navigate("/post")}
              >
                <div className="w-12 h-12 rounded-full bg-accent-purple/20 flex items-center justify-center mb-3">
                  <Plus className="w-6 h-6 text-accent-purple" />
                </div>
                <span className="font-medium text-text-primary">Post Trip</span>
                <span className="text-xs text-text-secondary mt-1">
                  Earn money
                </span>
              </GlassCard>
              <GlassCard
                className="flex flex-col items-center justify-center py-6 cursor-pointer hover:shadow-glow-purple transition-all"
                onClick={() => navigate("/my-trips")}
              >
                <div className="w-12 h-12 rounded-full bg-accent-teal/20 flex items-center justify-center mb-3">
                  <Briefcase className="w-6 h-6 text-accent-teal" />
                </div>
                <span className="font-medium text-text-primary">My Trips</span>
                <span className="text-xs text-text-secondary mt-1">
                  Manage trips
                </span>
              </GlassCard>
            </>
          )}
        </div>

        {/* Trust Badges */}
        {profile && (
          <div className="flex items-center gap-2 flex-wrap">
            {profile.is_verified && <StatusBadge type="verified" />}
            {(profile.total_trips || 0) >= 5 && <StatusBadge type="trusted" />}
            {typeof profile.rating === "number" && profile.rating > 0 && (
              <StatusBadge type="rating" value={profile.rating.toFixed(1)} />
            )}
          </div>
        )}

        {/* Content based on mode */}
        {loading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner size="lg" />
          </div>
        ) : mode === "sender" ? (
          <>
            {/* Available Trips */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-text-primary">
                  Available Trips
                </h2>
                <button
                  onClick={() => navigate("/search")}
                  className="text-sm text-accent-teal-light flex items-center gap-1"
                >
                  See all <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {recentTrips.length > 0 ? (
                <div className="space-y-3">
                  {recentTrips.map((trip) => (
                    <TripCard
                      key={trip?.id}
                      trip={trip}
                      traveler={trip.traveler}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<MapPin className="w-8 h-8 text-text-tertiary" />}
                  title="No trips available"
                  description="Check back later for new trips"
                />
              )}
            </section>

            {/* My Active Bookings */}
            {myBookings.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-lg font-semibold text-text-primary">
                    Active Bookings
                  </h2>
                  <button
                    onClick={() => navigate("/my-bookings")}
                    className="text-sm text-accent-teal-light flex items-center gap-1"
                  >
                    See all <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  {myBookings.map((booking) => (
                    <GlassCard
                      key={booking.id}
                      onClick={() => navigate(`/chat/${booking.id}`)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-text-primary">
                            {booking.weight_requested}kg Package
                          </p>
                          <p className="text-sm text-text-secondary">
                            ${booking.total_price}
                          </p>
                        </div>
                        <StatusBadge type={booking.status as any} />
                      </div>
                    </GlassCard>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <>
            {/* My Trips */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-text-primary">
                  My Trips
                </h2>
                <button
                  onClick={() => navigate("/my-trips")}
                  className="text-sm text-accent-teal-light flex items-center gap-1"
                >
                  See all <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {myTrips.length > 0 ? (
                <div className="space-y-3">
                  {myTrips.map((trip) => (
                    <TripCard key={trip.id} trip={trip} showTraveler={false} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<Briefcase className="w-8 h-8 text-text-tertiary" />}
                  title="No trips posted"
                  description="Post your first trip to start earning"
                  action={
                    <GradientButton onClick={() => navigate("/post")}>
                      <Plus className="w-5 h-5" />
                      Post Trip
                    </GradientButton>
                  }
                />
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
