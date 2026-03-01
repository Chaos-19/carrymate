import { useState, useEffect, useCallback } from "react";
import { Search, MapPin, X, SlidersHorizontal } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase, Trip, Profile } from "../lib/supabase";
import { Header } from "../components/Header";
import { Input } from "../components/Input";
import { TripCard } from "../components/TripCard";
import { GradientButton } from "../components/GradientButton";
import { LoadingSpinner } from "../components/LoadingScreen";
import { EmptyState } from "../components/EmptyState";

const PAGE_SIZE = 12;

interface TripWithTraveler extends Trip {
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

const emptyFilters: Filters = {
  origin: "",
  destination: "",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
  minRating: "",
};

function sanitizeSearchValue(value: string) {
  return value.trim().replace(/[,%()]/g, "");
}

export function SearchPage() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<TripWithTraveler[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [draftFilters, setDraftFilters] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchTrips = useCallback(
    async (targetPage: number, replace: boolean) => {
      if (replace) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        let eligibleTravelerIds: string[] | null = null;
        if (filters.minRating) {
          const minRating = parseFloat(filters.minRating);
          if (!Number.isNaN(minRating)) {
            const { data: ratedProfiles, error: ratedProfilesError } = await supabase
              .from("profiles")
              .select("id")
              .gte("rating", minRating);
            if (ratedProfilesError) throw ratedProfilesError;
            eligibleTravelerIds = (ratedProfiles || []).map((p) => p.id);
            if (eligibleTravelerIds.length === 0) {
              setTotalCount(0);
              if (replace) setTrips([]);
              return;
            }
          }
        }

        let query = supabase
          .from("trips")
          .select("*", { count: "exact" })
          .eq("status", "active")
          .gte("departure_date", new Date().toISOString().split("T")[0])
          .order("departure_date", { ascending: true });

        if (user) {
          query = query.neq("traveler_id", user.id);
        }

        if (filters.origin.trim()) {
          query = query.ilike("origin_city", `%${sanitizeSearchValue(filters.origin)}%`);
        }

        if (filters.destination.trim()) {
          query = query.ilike(
            "destination_city",
            `%${sanitizeSearchValue(filters.destination)}%`,
          );
        }

        if (filters.dateFrom) {
          query = query.gte("departure_date", filters.dateFrom);
        }

        if (filters.dateTo) {
          query = query.lte("departure_date", filters.dateTo);
        }

        if (filters.minPrice) {
          const minPrice = parseFloat(filters.minPrice);
          if (!Number.isNaN(minPrice)) {
            query = query.gte("price_per_kg", minPrice);
          }
        }

        if (filters.maxPrice) {
          const maxPrice = parseFloat(filters.maxPrice);
          if (!Number.isNaN(maxPrice)) {
            query = query.lte("price_per_kg", maxPrice);
          }
        }

        if (eligibleTravelerIds && eligibleTravelerIds.length > 0) {
          query = query.in("traveler_id", eligibleTravelerIds);
        }

        const normalizedQuery = sanitizeSearchValue(searchQuery);
        if (normalizedQuery) {
          query = query.or(
            `origin_city.ilike.%${normalizedQuery}%,destination_city.ilike.%${normalizedQuery}%,origin_code.ilike.%${normalizedQuery}%,destination_code.ilike.%${normalizedQuery}%`,
          );
        }

        const from = (targetPage - 1) * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;
        const { data: tripsData, count, error } = await query.range(from, to);
        if (error) throw error;

        const travelerIds = [...new Set((tripsData || []).map((trip) => trip.traveler_id))];
        const { data: profiles } = travelerIds.length
          ? await supabase.from("profiles").select("*").in("id", travelerIds)
          : { data: [] as Profile[] };

        const nextTrips = (tripsData || []).map((trip) => ({
          ...trip,
          traveler: profiles?.find((p) => p.id === trip.traveler_id) || null,
        }));

        setTotalCount(count || 0);
        setTrips((prev) => {
          if (replace) return nextTrips;
          const existingIds = new Set(prev.map((trip) => trip.id));
          const appendable = nextTrips.filter((trip) => !existingIds.has(trip.id));
          return [...prev, ...appendable];
        });
      } catch (error) {
        console.error("Error fetching trips:", error);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filters, searchQuery, user],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchTrips(1, true);
    }, 250);

    return () => clearTimeout(timer);
  }, [fetchTrips]);

  const applyFilters = () => {
    setFilters(draftFilters);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setDraftFilters(emptyFilters);
    setFilters(emptyFilters);
  };

  const removeFilter = (key: keyof Filters) => {
    setFilters((prev) => ({ ...prev, [key]: "" }));
    setDraftFilters((prev) => ({ ...prev, [key]: "" }));
  };

  const openFilters = () => {
    setDraftFilters(filters);
    setShowFilters(true);
  };

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchTrips(nextPage, false);
  };

  const hasActiveFilters = Object.values(filters).some((value) => value !== "");
  const hasMore = trips.length < totalCount;

  return (
    <div className="min-h-screen pt-3">
      <Header title="Find Trips" showBack />

      <div className="p-4 space-y-4">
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
            onClick={openFilters}
            aria-label="Open filters"
            className={`w-12 h-12 rounded-md flex items-center justify-center transition-colors ${
              hasActiveFilters
                ? "bg-accent-purple text-white"
                : "bg-background-glass border border-border-distinct text-text-secondary hover:text-text-primary"
            }`}
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center gap-2 flex-wrap">
            {filters.origin && (
              <FilterChip label={`From: ${filters.origin}`} onRemove={() => removeFilter("origin")} />
            )}
            {filters.destination && (
              <FilterChip
                label={`To: ${filters.destination}`}
                onRemove={() => removeFilter("destination")}
              />
            )}
            {filters.dateFrom && (
              <FilterChip
                label={`After: ${filters.dateFrom}`}
                onRemove={() => removeFilter("dateFrom")}
              />
            )}
            {filters.dateTo && (
              <FilterChip
                label={`Before: ${filters.dateTo}`}
                onRemove={() => removeFilter("dateTo")}
              />
            )}
            {filters.minPrice && (
              <FilterChip label={`Min: $${filters.minPrice}`} onRemove={() => removeFilter("minPrice")} />
            )}
            {filters.maxPrice && (
              <FilterChip label={`Max: $${filters.maxPrice}`} onRemove={() => removeFilter("maxPrice")} />
            )}
            {filters.minRating && (
              <FilterChip
                label={`Rating: ${filters.minRating}+`}
                onRemove={() => removeFilter("minRating")}
              />
            )}
            <button onClick={clearFilters} className="text-xs text-accent-error hover:underline">
              Clear all
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : trips.length > 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-text-secondary">
              {trips.length} of {totalCount} trip{totalCount !== 1 ? "s" : ""} shown
            </p>
            {trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} traveler={trip.traveler} />
            ))}
            {hasMore && (
              <GradientButton
                variant="secondary"
                fullWidth
                onClick={loadMore}
                loading={loadingMore}
              >
                Load More
              </GradientButton>
            )}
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

      {showFilters && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowFilters(false)}
          />
          <div className="relative w-full max-w-md bg-background-app border-t border-border-distinct rounded-t-2xl p-6 animate-slide-up mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-text-primary">Filters</h2>
              <button
                onClick={() => setShowFilters(false)}
                aria-label="Close filters"
                className="w-8 h-8 rounded-full bg-background-glass flex items-center justify-center"
              >
                <X className="w-5 h-5 text-text-secondary" />
              </button>
            </div>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              <Input
                label="Origin"
                placeholder="City"
                value={draftFilters.origin}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, origin: e.target.value }))
                }
                icon={<MapPin className="w-5 h-5" />}
              />

              <Input
                label="Destination"
                placeholder="City"
                value={draftFilters.destination}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, destination: e.target.value }))
                }
                icon={<MapPin className="w-5 h-5" />}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  type="date"
                  label="From Date"
                  value={draftFilters.dateFrom}
                  onChange={(e) =>
                    setDraftFilters((prev) => ({ ...prev, dateFrom: e.target.value }))
                  }
                />
                <Input
                  type="date"
                  label="To Date"
                  value={draftFilters.dateTo}
                  onChange={(e) =>
                    setDraftFilters((prev) => ({ ...prev, dateTo: e.target.value }))
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  type="number"
                  label="Min Price/kg"
                  placeholder="$0"
                  value={draftFilters.minPrice}
                  onChange={(e) =>
                    setDraftFilters((prev) => ({ ...prev, minPrice: e.target.value }))
                  }
                />
                <Input
                  type="number"
                  label="Max Price/kg"
                  placeholder="$100"
                  value={draftFilters.maxPrice}
                  onChange={(e) =>
                    setDraftFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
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
                value={draftFilters.minRating}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, minRating: e.target.value }))
                }
              />
            </div>

            <div className="flex gap-3 mt-6">
              <GradientButton variant="secondary" onClick={clearFilters} fullWidth>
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
      <button onClick={onRemove} aria-label={`Remove ${label}`} className="hover:text-text-primary">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}
