import type { SupabaseClient } from "@supabase/supabase-js";
import type { GalleryRecipe } from "@/components/gallery-card";
import { fetchRecipesByIds, GALLERY_PAGE_SIZE } from "@/lib/gallery-query";
import { unwrap } from "@/lib/supabase/unwrap";

export interface CollectionDetail {
  id: number;
  user_id: string;
  name: string;
  description: string | null;
  is_public: boolean;
  item_count: number;
  user_display_name: string | null;
  user_username: string | null;
  /** Every recipe in the collection, newest first. */
  recipeIds: number[];
  /** The first page of those recipes. */
  recipes: GalleryRecipe[];
}

/** Null when the collection doesn't exist or this client may not see it. */
export async function fetchCollectionDetail(
  supabase: SupabaseClient,
  id: number,
): Promise<CollectionDetail | null> {
  const collection = unwrap(
    await supabase
      .from("collections")
      .select("id, user_id, name, description, is_public, item_count")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!collection) return null;

  const [profileResult, itemsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, username")
      .eq("id", collection.user_id)
      .maybeSingle(),
    supabase
      .from("collection_items")
      .select("recipe_id")
      .eq("collection_id", id)
      .order("created_at", { ascending: false }),
  ]);
  const profile = unwrap(profileResult);
  const recipeIds = (unwrap(itemsResult) ?? []).map(
    (item) => item.recipe_id as number,
  );
  const recipes = await fetchRecipesByIds(
    supabase,
    recipeIds.slice(0, GALLERY_PAGE_SIZE),
  );

  return {
    ...collection,
    user_display_name: profile?.display_name ?? null,
    user_username: profile?.username ?? null,
    recipeIds,
    recipes,
  };
}
