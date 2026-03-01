import { supabase, Profile } from "../supabase";

export async function getProfileById(userId: string) {
  return supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
}

export async function listProfilesByIds(ids: string[]) {
  if (ids.length === 0) {
    return { data: [] as Profile[], error: null as Error | null };
  }

  return supabase.from("profiles").select("*").in("id", ids);
}

export async function listProfileSummariesByIds(ids: string[]) {
  if (ids.length === 0) {
    return {
      data: [] as Pick<
        Profile,
        "id" | "full_name" | "avatar_url" | "is_verified"
      >[],
      error: null as Error | null,
    };
  }

  return supabase
    .from("profiles")
    .select("id, full_name, avatar_url, is_verified")
    .in("id", ids);
}

export async function updateProfile(
  userId: string,
  updates: Pick<Profile, "full_name" | "phone" | "bio">,
) {
  return supabase
    .from("profiles")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);
}

export async function listProfileIdsByMinRating(minRating: number) {
  return supabase.from("profiles").select("id").gte("rating", minRating);
}

export async function updateProfileRating(
  userId: string,
  rating: number,
  totalReviews: number,
) {
  return supabase
    .from("profiles")
    .update({ rating, total_reviews: totalReviews })
    .eq("id", userId);
}

