"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { AuthPrompt } from "@/components/auth-prompt";
import { BackButton } from "@/components/back-button";
import type { GalleryRecipe } from "@/components/gallery-card";
import { GalleryGrid } from "@/components/gallery-grid";
import { LoadError } from "@/components/load-error";
import { NotFoundContent } from "@/components/not-found-content";
import { PageSpinner } from "@/components/page-spinner";
import { useUser } from "@/hooks/use-user";
import { fetchRecipesByIds, GALLERY_PAGE_SIZE } from "@/lib/gallery-query";
import { loadSupabase } from "@/lib/supabase/lazy";
import { unwrap } from "@/lib/supabase/unwrap";

interface HistoryDetail {
  queryText: string | null;
  imagePath: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
  blurDataUrl: string | null;
  /** Best match first. */
  recipeIds: number[];
  recipes: GalleryRecipe[];
}

async function fetchDetail(
  id: number,
  userId: string,
): Promise<HistoryDetail | null> {
  const supabase = await loadSupabase();
  const [recommendationResult, matchesResult] = await Promise.all([
    supabase
      .from("recommendations")
      .select(
        "image_path, image_width, image_height, blur_data_url, query_text",
      )
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("recommendation_results")
      .select("recipe_id")
      .eq("recommendation_id", id)
      .order("rank", { ascending: true }),
  ]);
  const recommendation = unwrap(recommendationResult);
  if (!recommendation) return null;

  const recipeIds = (unwrap(matchesResult) ?? []).map(
    (r) => r.recipe_id as number,
  );
  return {
    queryText: recommendation.query_text,
    imagePath: recommendation.image_path,
    imageWidth: recommendation.image_width,
    imageHeight: recommendation.image_height,
    blurDataUrl: recommendation.blur_data_url,
    recipeIds,
    recipes: await fetchRecipesByIds(
      supabase,
      recipeIds.slice(0, GALLERY_PAGE_SIZE),
    ),
  };
}

export function RecommendHistoryDetail({ id }: { id: number }) {
  const t = useTranslations("recommend");
  const { user, loading } = useUser();
  const [result, setResult] = useState<{ detail: HistoryDetail | null } | null>(
    null,
  );
  const [hasFailed, setHasFailed] = useState(false);
  const userId = user?.id;

  const load = useCallback(async () => {
    if (!userId) return;
    setHasFailed(false);
    try {
      setResult({ detail: await fetchDetail(id, userId) });
    } catch (error) {
      console.error("Failed to load recommendation:", error);
      setHasFailed(true);
    }
  }, [id, userId]);

  useEffect(() => void load(), [load]);

  if (!loading && !user) {
    return (
      <AuthPrompt
        title={t("historyAuthTitle")}
        description={t("historyAuthDescription")}
        next={`/recommend/history/${id}`}
      />
    );
  }
  if (hasFailed) return <LoadError onRetry={() => void load()} />;
  if (!result) return <PageSpinner />;
  if (!result.detail) return <NotFoundContent />;

  const { detail } = result;
  return (
    <div className="container py-8 md:py-12">
      <div className="flex flex-col gap-6">
        <BackButton
          label={t("backToHistory")}
          fallbackHref="/recommend/history"
        />
        <div className="flex flex-col items-center gap-2">
          <Text as="p" type="supporting">
            {detail.imagePath ? t("yourPhoto") : t("yourSearch")}
          </Text>
          {detail.imagePath ? (
            <Image
              src={detail.imagePath}
              alt=""
              width={detail.imageWidth ?? 300}
              height={detail.imageHeight ?? 300}
              className="max-h-60 w-auto rounded-lg border border-border object-contain"
              // Search photos have no resized variants for the loader to pick
              unoptimized
              placeholder={detail.blurDataUrl ? "blur" : "empty"}
              blurDataURL={detail.blurDataUrl ?? undefined}
            />
          ) : (
            <Card variant="muted" padding={3}>
              <Text>&ldquo;{detail.queryText}&rdquo;</Text>
            </Card>
          )}
        </div>
        {detail.recipes.length > 0 ? (
          <>
            <Heading level={1} type="display-3">
              {t("matchedRecipes", { count: detail.recipes.length })}
            </Heading>
            <GalleryGrid
              initialRecipes={detail.recipes}
              recipeIds={detail.recipeIds}
            />
          </>
        ) : (
          <EmptyState
            title={t("noResultsHistory")}
            icon={<SearchX className="h-8 w-8" />}
            headingLevel={1}
          />
        )}
      </div>
    </div>
  );
}
