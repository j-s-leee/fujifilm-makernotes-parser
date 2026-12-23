"use client";

import Image from "next/image";
import { SearchX } from "lucide-react";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { GalleryGrid } from "@/components/gallery-grid";
import type { GalleryRecipe } from "@/components/gallery-card";
import { useTranslations } from "next-intl";
import { RECOMMEND_AD_INTERVAL } from "@/lib/adsense";

interface RecommendResultsProps {
  recipes: GalleryRecipe[];
  uploadedImageUrl: string | null;
  queryText?: string;
}

export function RecommendResults({
  recipes,
  uploadedImageUrl,
  queryText,
}: RecommendResultsProps) {
  const t = useTranslations("recommend");

  if (recipes.length === 0) {
    return (
      <EmptyState
        title={t("noResults")}
        icon={<SearchX className="h-8 w-8" />}
        headingLevel={2}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Query preview */}
      {uploadedImageUrl ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t("yourPhoto")}
          </p>
          <div className="overflow-hidden rounded-lg border border-border">
            <Image
              src={uploadedImageUrl}
              alt="Uploaded photo"
              width={300}
              height={300}
              className="max-h-60 w-auto object-contain"
              unoptimized
            />
          </div>
        </div>
      ) : queryText ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t("yourSearch")}
          </p>
          <p className="text-sm text-foreground rounded-lg border border-border bg-muted/50 px-4 py-2">
            &ldquo;{queryText}&rdquo;
          </p>
        </div>
      ) : null}

      {/* Results grid */}
      <div>
        <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-4">
          {t("similarRecipes", { count: recipes.length })}
        </h2>
        <GalleryGrid
          initialRecipes={recipes}
          adInterval={RECOMMEND_AD_INTERVAL}
        />
      </div>
    </div>
  );
}
