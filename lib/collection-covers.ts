import type { SupabaseClient } from "@supabase/supabase-js";
import { unwrap } from "@/lib/supabase/unwrap";
import { getThumbnailUrl } from "@/lib/get-thumbnail-url";

const COVERS_PER_COLLECTION = 4;

/** Newest thumbnails (up to 4) for each collection, in one round trip. */
export async function fetchCollectionCovers(
  supabase: SupabaseClient,
  collectionIds: number[],
): Promise<Map<number, string[]>> {
  const covers = new Map<number, string[]>();
  if (collectionIds.length === 0) return covers;

  const result = await supabase
    .from("collections")
    .select("id, collection_items(recipe:recipes(thumbnail_path, thumbnail_width))")
    .in("id", collectionIds)
    .order("created_at", {
      referencedTable: "collection_items",
      ascending: false,
    })
    .limit(COVERS_PER_COLLECTION, { referencedTable: "collection_items" });

  type Row = {
    id: number;
    collection_items: {
      recipe: { thumbnail_path: string | null; thumbnail_width: number | null } | null;
    }[];
  };

  for (const row of (unwrap(result) ?? []) as unknown as Row[]) {
    const urls = row.collection_items
      .map(({ recipe }) =>
        recipe?.thumbnail_width
          ? recipe.thumbnail_path
          : getThumbnailUrl(recipe?.thumbnail_path ?? null),
      )
      .filter((url): url is string => !!url);
    covers.set(row.id, urls);
  }
  return covers;
}
