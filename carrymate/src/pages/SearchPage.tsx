import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  MapPin,
  Calendar,
  Filter,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase, Trip, Profile } from "../lib/supabase";
import { Header } from "../components/Header";
import { GlassCard } from "../components/GlassCard";
import { Input } from "../components/Input";
import { TripCard } from "../components/TripCard";
import { GradientButton } from "../components/GradientButton";
import { LoadingSpinner } from "../components/LoadingScreen";
import { EmptyState } from "../components/EmptyState";
import { Key } from "react";

interface TripWithTraveler extends Trip {
  origin_city: any;
  destination_city: any;
  origin_code: any;
  destination_code: any;
  departure_date: string;
  price_per_kg: number;
  id: Key;
  traveler?: Profile | null;
}

interface Filters {
  origin: string;
  destination: string;
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
  minRating: string;
}

export function SearchPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [trips, setTrips] = useState<TripWithTraveler[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<Filters>({
    origin: "",
    destination: "",
    dateFrom: "",
    dateTo: "",
    minPrice: "",
    maxPrice: "",
    minRating: "",
  });

  useEffect(() => {
    fetchTrips();
  }, []);

  const fetchTrips = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("trips")
        .select("*")
        .eq("status", "active")
        .gte("departure_date", new Date().toISOString().split("T")[0])
        .order("departure_date", { ascending: true });

      if (user) {
        query = query.neq("traveler_id", user.id);
      }

      const { data: tripsData, error } = await query;

      if (error) throw error;

      if (tripsData && tripsData.length > 0) {
        const travelerIds = [...new Set(tripsData.map((t) => t.traveler_id))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("*")
          .in("id", travelerIds);

        const tripsWithTravelers = tripsData.map((trip) => ({
          ...trip,
          traveler: profiles?.find((p) => p.id === trip.traveler_id) || null,
        }));

        setTrips(tripsWithTravelers);
      } else {
        setTrips([]);
      }
    } catch (error) {
      console.error("Error fetching trips:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    setShowFilters(false);
    // Filter is applied in filteredTrips
  };

  const clearFilters = () => {
    setFilters({
      origin: "",
      destination: "",
      dateFrom: "",
      dateTo: "",
      minPrice: "",
      maxPrice: "",
      minRating: "",
    });
  };

  const filteredTrips = trips.filter((trip) => {
    // Search query filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        trip.origin_city.toLowerCase().includes(query) ||
        trip.destination_city.toLowerCase().includes(query) ||
        trip.origin_code.toLowerCase().includes(query) ||
        trip.destination_code.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // Origin filter
    if (filters.origin) {
      const origin = filters.origin.toLowerCase();
      if (
        !trip.origin_city.toLowerCase().includes(origin) &&
        !trip.origin_code.toLowerCase().includes(origin)
      ) {
        return false;
      }
    }

    // Destination filter
    if (filters.destination) {
      const dest = filters.destination.toLowerCase();
      if (
        !trip.destination_city.toLowerCase().includes(dest) &&
        !trip.destination_code.toLowerCase().includes(dest)
      ) {
        return false;
      }
    }

    // Date range filter
    if (filters.dateFrom && trip.departure_date < filters.dateFrom)
      return false;
    if (filters.dateTo && trip.departure_date > filters.dateTo) return false;

    // Price filter
    if (filters.minPrice && trip.price_per_kg < parseFloat(filters.minPrice))
      return false;
    if (filters.maxPrice && trip.price_per_kg > parseFloat(filters.maxPrice))
      return false;

    // Rating filter
    if (filters.minRating && trip.traveler) {
      if (
        !trip.traveler.rating ||
        trip.traveler.rating < parseFloat(filters.minRating)
      ) {
        return false;
      }
    }

    return true;
  });

  const hasActiveFilters = Object.values(filters).some((v) => v !== "");

  return (
    <div className="min-h-screen pt-3">
      <Header title="Find Trips" showBack />

      <div className="p-4 space-y-4">
        {/* Search Bar */}
        <div className="flex gap-2">
          <div className="flex-1">
            <Input
              type="text"
              placeholder="Search cities or airports..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={<Search className="w-5 h-5" />}
            />
          </div>
          <button
            onClick={() => setShowFilters(true)}
            className={`w-12 h-12 rounded-md flex items-center justify-center transition-colors ${
              hasActiveFilters
                ? "bg-accent-purple text-white"
                : "bg-background-glass border border-border-distinct text-text-secondary hover:text-text-primary"
            }`}
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>

        {/* Active Filters Display */}
        {hasActiveFilters && (
          <div className="flex items-center gap-2 flex-wrap">
            {filters.origin && (
              <FilterChip
                label={`From: ${filters.origin}`}
                onRemove={() => setFilters((f) => ({ ...f, origin: "" }))}
              />
            )}
            {filters.destination && (
              <FilterChip
                label={`To: ${filters.destination}`}
                onRemove={() => setFilters((f) => ({ ...f, destination: "" }))}
              />
            )}
            {filters.dateFrom && (
              <FilterChip
                label={`After: ${filters.dateFrom}`}
                onRemove={() => setFilters((f) => ({ ...f, dateFrom: "" }))}
              />
            )}
            {filters.dateTo && (
              <FilterChip
                label={`Before: ${filters.dateTo}`}
                onRemove={() => setFilters((f) => ({ ...f, dateTo: "" }))}
              />
            )}
            {filters.minPrice && (
              <FilterChip
                label={`Min: $${filters.minPrice}`}
                onRemove={() => setFilters((f) => ({ ...f, minPrice: "" }))}
              />
            )}
            {filters.maxPrice && (
              <FilterChip
                label={`Max: $${filters.maxPrice}`}
                onRemove={() => setFilters((f) => ({ ...f, maxPrice: "" }))}
              />
            )}
            {filters.minRating && (
              <FilterChip
                label={`Rating: ${filters.minRating}+`}
                onRemove={() => setFilters((f) => ({ ...f, minRating: "" }))}
              />
            )}
            <button
              onClick={clearFilters}
              className="text-xs text-accent-error hover:underline"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : filteredTrips.length > 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-text-secondary">
              {filteredTrips.length} trip{filteredTrips.length !== 1 ? "s" : ""}{" "}
              found
            </p>
            {filteredTrips.map((trip) => (
              <TripCard key={trip.id} trip={trip} traveler={trip.traveler} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<MapPin className="w-8 h-8 text-text-tertiary" />}
            title="No trips found"
            description={
              searchQuery || hasActiveFilters
                ? "Try adjusting your filters"
                : "Check back later for new trips"
            }
            action={
              hasActiveFilters ? (
                <GradientButton variant="secondary" onClick={clearFilters}>
                  Clear Filters
                </GradientButton>
              ) : undefined
            }
          />
        )}
      </div>

      {/* Filter Modal */}
      {showFilters && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowFilters(false)}
          />
          <div className="relative w-full max-w-md bg-background-app border-t border-border-distinct rounded-t-2xl p-6 animate-slide-up mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-text-primary">
                Filters
              </h2>
              <button
                onClick={() => setShowFilters(false)}
                className="w-8 h-8 rounded-full bg-background-glass flex items-center justify-center"
              >
                <X className="w-5 h-5 text-text-secondary" />
              </button>
            </div>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              <Input
                label="Origin"
                placeholder="City or airport code"
                value={filters.origin}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, origin: e.target.value }))
                }
                icon={<MapPin className="w-5 h-5" />}
              />

              <Input
                label="Destination"
                placeholder="City or airport code"
                value={filters.destination}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, destination: e.target.value }))
                }
                icon={<MapPin className="w-5 h-5" />}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  type="date"
                  label="From Date"
                  value={filters.dateFrom}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, dateFrom: e.target.value }))
                  }
                />
                <Input
                  type="date"
                  label="To Date"
                  value={filters.dateTo}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, dateTo: e.target.value }))
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  type="number"
                  label="Min Price/kg"
                  placeholder="$0"
                  value={filters.minPrice}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, minPrice: e.target.value }))
                  }
                />
                <Input
                  type="number"
                  label="Max Price/kg"
                  placeholder="$100"
                  value={filters.maxPrice}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, maxPrice: e.target.value }))
                  }
                />
              </div>

              <Input
                type="number"
                label="Minimum Rating"
                placeholder="4.0"
                min="1"
                max="5"
                step="0.5"
                value={filters.minRating}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, minRating: e.target.value }))
                }
              />
            </div>

            <div className="flex gap-3 mt-6">
              <GradientButton
                variant="secondary"
                onClick={clearFilters}
                fullWidth
              >
                Clear
              </GradientButton>
              <GradientButton onClick={applyFilters} fullWidth>
                Apply Filters
              </GradientButton>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slide-up {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-background-glass border border-border-distinct text-xs text-text-secondary">
      {label}
      <button onClick={onRemove} className="hover:text-text-primary">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}
