"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { loadSupabase } from "@/lib/supabase/lazy";
import { fetchGalleryPage, fetchRecipesByIds, GALLERY_PAGE_SIZE } from "@/lib/gallery-query";
import { useUserInteractions } from "@/contexts/user-interactions-context";
import { GalleryCard, type GalleryRecipe } from "@/components/gallery-card";
import { FeedAdCard, feedAdsEnabled } from "@/components/feed-ad-card";
import { FEED_AD_INTERVAL } from "@/lib/adsense";

interface GalleryGridProps {
  initialRecipes: GalleryRecipe[];
  simulation?: string;
  sort?: string;
  sensor?: string;
  camera?: string;
  lens?: string;
  userId?: string;
  /**
   * Fixed, ordered list to page through (saved recipes, collections, search
   * results). initialRecipes must hold its first page.
   */
  recipeIds?: number[];
  /** Insert an ad card after every N recipes. 0 disables ads. */
  adInterval?: number;
}

const COLUMN_COUNT = 3;

/**
 * Puts each card in the shortest column so far. Unlike CSS multi-column
 * layout, adding cards never moves the ones already on screen.
 */
function toColumns(recipes: GalleryRecipe[]) {
  const columns = Array.from({ length: COLUMN_COUNT }, () => ({
    height: 0,
    items: [] as { recipe: GalleryRecipe; index: number }[],
  }));
  recipes.forEach((recipe, index) => {
    const shortest = columns.reduce((a, b) => (b.height < a.height ? b : a));
    shortest.items.push({ recipe, index });
    shortest.height +=
      recipe.thumbnail_width && recipe.thumbnail_height
        ? recipe.thumbnail_height / recipe.thumbnail_width
        : 1;
  });
  return columns.map((column) => column.items);
}

export function GalleryGrid({
  initialRecipes,
  simulation,
  sort,
  sensor,
  camera,
  lens,
  userId,
  recipeIds,
  adInterval = FEED_AD_INTERVAL,
}: GalleryGridProps) {
  const [recipes, setRecipes] = useState<GalleryRecipe[]>(initialRecipes);
  const [loading, setLoading] = useState(false);
  const startsWithMore = recipeIds
    ? recipeIds.length > GALLERY_PAGE_SIZE
    : initialRecipes.length >= GALLERY_PAGE_SIZE;
  const [hasMore, setHasMore] = useState(startsWithMore);
  const idOffsetRef = useRef(GALLERY_PAGE_SIZE);
  const cursorRef = useRef<GalleryRecipe | null>(
    initialRecipes.length > 0
      ? initialRecipes[initialRecipes.length - 1]
      : null,
  );
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { mergeLikeCounts } = useUserInteractions();

  // Reset when filters change
  useEffect(() => {
    setRecipes(initialRecipes);
    setHasMore(startsWithMore);
    idOffsetRef.current = GALLERY_PAGE_SIZE;
    cursorRef.current =
      initialRecipes.length > 0
        ? initialRecipes[initialRecipes.length - 1]
        : null;
    mergeLikeCounts(initialRecipes);
  }, [initialRecipes, startsWithMore, mergeLikeCounts]);

  const fetchMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);

    try {
      const supabase = await loadSupabase();
      let newRecipes: GalleryRecipe[];

      if (recipeIds) {
        const offset = idOffsetRef.current;
        newRecipes = await fetchRecipesByIds(
          supabase,
          recipeIds.slice(offset, offset + GALLERY_PAGE_SIZE),
        );
        idOffsetRef.current = offset + GALLERY_PAGE_SIZE;
        setHasMore(idOffsetRef.current < recipeIds.length);
      } else {
        const cursor = cursorRef.current;
        if (!cursor) return;
        newRecipes = await fetchGalleryPage(
          supabase,
          { simulation, sort, sensor, camera, lens, userId },
          cursor,
        );
        setHasMore(newRecipes.length >= GALLERY_PAGE_SIZE);
        cursorRef.current = newRecipes[newRecipes.length - 1] ?? cursor;
      }

      setRecipes((prev) => {
        // A cached first page can overlap with live results
        const seen = new Set(prev.map((r) => r.id));
        return [...prev, ...newRecipes.filter((r) => !seen.has(r.id))];
      });
      mergeLikeCounts(newRecipes);
    } catch (error) {
      console.error("Failed to load more recipes:", error);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [
    loading,
    hasMore,
    simulation,
    sort,
    sensor,
    camera,
    lens,
    userId,
    recipeIds,
    mergeLikeCounts,
  ]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchMore();
        }
      },
      // Start early, so the next page is usually ready before the end
      { rootMargin: "800px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchMore]);

  const columns = useMemo(() => toColumns(recipes), [recipes]);

  return (
    <div>
      {/* On phones the columns dissolve and `order` restores the feed order */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {columns.map((column, columnIndex) => (
          <div
            key={columnIndex}
            className="contents sm:flex sm:min-w-0 sm:flex-1 sm:flex-col sm:gap-4"
          >
            {column.map(({ recipe, index }) => {
              // Ads only go *between* cards, never after the last one
              const showAd =
                feedAdsEnabled &&
                adInterval > 0 &&
                (index + 1) % adInterval === 0 &&
                index < recipes.length - 1;
              return (
                <div
                  key={recipe.id}
                  style={{ order: index }}
                  className={`flex flex-col gap-4 ${
                    index >= initialRecipes.length
                      ? "duration-300 animate-in fade-in slide-in-from-bottom-2 motion-reduce:animate-none"
                      : ""
                  }`}
                >
                  <GalleryCard recipe={recipe} priority={index < 3} />
                  {showAd && <FeedAdCard />}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div ref={sentinelRef} className="flex justify-center py-8">
        {loading && (
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        )}
      </div>
    </div>
  );
}
