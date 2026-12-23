import type { SupabaseClient } from "@supabase/supabase-js";
import type { GalleryRecipe } from "@/components/gallery-card";
import { GALLERY_SELECT } from "@/lib/queries";
import { unwrap } from "@/lib/supabase/unwrap";

export const GALLERY_PAGE_SIZE = 24;

export interface GalleryFilters {
  simulation?: string;
  sensor?: string;
  camera?: string;
  lens?: string;
  userId?: string;
  /** "popular" sorts by likes; anything else is newest first. */
  sort?: string;
}

/** One page of recipes; pass the last recipe of the previous page as cursor. */
export async function fetchGalleryPage(
  supabase: SupabaseClient,
  filters: GalleryFilters,
  cursor?: Pick<GalleryRecipe, "id" | "like_count" | "created_at">,
): Promise<GalleryRecipe[]> {
  let query = supabase.from("recipes_with_stats").select(GALLERY_SELECT);

  if (filters.simulation) query = query.eq("simulation", filters.simulation);
  if (filters.sensor) query = query.eq("sensor_generation", filters.sensor);
  if (filters.camera) query = query.eq("camera_model", filters.camera);
  if (filters.lens) query = query.eq("lens_model", filters.lens);
  if (filters.userId) query = query.eq("user_id", filters.userId);

  const sortColumn = filters.sort === "popular" ? "like_count" : "created_at";
  if (cursor) {
    const value = cursor[sortColumn];
    query = query.or(
      `${sortColumn}.lt.${value},and(${sortColumn}.eq.${value},id.lt.${cursor.id})`,
    );
  }

  const result = await query
    .order(sortColumn, { ascending: false })
    .order("id", { ascending: false })
    .limit(GALLERY_PAGE_SIZE);
  return (unwrap(result) ?? []) as GalleryRecipe[];
}

/** Recipes for the given IDs, in the given order. Deleted recipes are skipped. */
export async function fetchRecipesByIds(
  supabase: SupabaseClient,
  ids: number[],
): Promise<GalleryRecipe[]> {
  if (ids.length === 0) return [];
  const result = await supabase
    .from("recipes_with_stats")
    .select(GALLERY_SELECT)
    .in("id", ids);
  const byId = new Map(
    ((unwrap(result) ?? []) as GalleryRecipe[]).map((r) => [r.id, r]),
  );
  return ids.map((id) => byId.get(id)).filter((r): r is GalleryRecipe => !!r);
}
