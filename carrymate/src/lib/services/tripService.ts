import { supabase, Trip, TripInsert } from "../supabase";

export interface SearchTripsParams {
  userId?: string;
  page: number;
  pageSize: number;
  searchQuery: string;
  filters: {
    origin: string;
    destination: string;
    dateFrom: string;
    dateTo: string;
    minPrice: string;
    maxPrice: string;
    minRating: string;
  };
}

function sanitizeSearchValue(value: string) {
  return value.trim().replace(/[,%()]/g, "");
}

export async function getTripById(tripId: string) {
  return supabase.from("trips").select("*").eq("id", tripId).maybeSingle();
}

export async function getTripsByIds(tripIds: string[]) {
  if (tripIds.length === 0) {
    return { data: [] as Trip[], error: null as Error | null };
  }
  return supabase.from("trips").select("*").in("id", tripIds);
}

export async function getSenderHomeTrips(userId: string) {
  return supabase
    .from("trips")
    .select("*")
    .eq("status", "active")
    .neq("traveler_id", userId)
    .gte("departure_date", new Date().toISOString().split("T")[0])
    .order("departure_date", { ascending: true })
    .limit(5);
}

export async function getTravelerHomeTrips(userId: string) {
  return supabase
    .from("trips")
    .select("*")
    .eq("traveler_id", userId)
    .eq("status", "active")
    .order("departure_date", { ascending: true })
    .limit(5);
}

export async function getTripsByTraveler(userId: string) {
  return supabase
    .from("trips")
    .select("*")
    .eq("traveler_id", userId)
    .order("departure_date", { ascending: false });
}

export async function createTrip(tripData: TripInsert) {
  return supabase.from("trips").insert(tripData);
}

export async function updateTripStatus(tripId: string, status: string) {
  return supabase.from("trips").update({ status }).eq("id", tripId);
}

export async function getTripRemainingWeight(tripId: string) {
  return supabase.rpc("get_trip_remaining_weight", { p_trip_id: tripId });
}

export async function searchTrips(params: SearchTripsParams) {
  const { userId, page, pageSize, searchQuery, filters } = params;

  let eligibleTravelerIds: string[] | null = null;
  if (filters.minRating) {
    const minRating = parseFloat(filters.minRating);
    if (!Number.isNaN(minRating)) {
      const { data: ratedProfiles, error: ratedProfilesError } = await supabase
        .from("profiles")
        .select("id")
        .gte("rating", minRating);
      if (ratedProfilesError) {
        return { data: null, count: 0, error: ratedProfilesError };
      }
      eligibleTravelerIds = (ratedProfiles || []).map((p) => p.id);
      if (eligibleTravelerIds.length === 0) {
        return { data: [] as Trip[], count: 0, error: null };
      }
    }
  }

  let query = supabase
    .from("trips")
    .select("*", { count: "exact" })
    .eq("status", "active")
    .gte("departure_date", new Date().toISOString().split("T")[0])
    .order("departure_date", { ascending: true });

  if (userId) {
    query = query.neq("traveler_id", userId);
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

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await query.range(from, to);

  return { data: data || [], count: count || 0, error };
}
