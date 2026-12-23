"use client";

import { useEffect, useState } from "react";
import { Bookmark, Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { AuthPrompt } from "@/components/auth-prompt";
import type { GalleryRecipe } from "@/components/gallery-card";
import { GalleryGrid } from "@/components/gallery-grid";
import { LoadError } from "@/components/load-error";
import { PageHeader } from "@/components/page-header";
import { GalleryGridSkeleton } from "@/components/skeletons";
import { useUserInteractions } from "@/contexts/user-interactions-context";
import { useUser } from "@/hooks/use-user";
import { fetchRecipesByIds, GALLERY_PAGE_SIZE } from "@/lib/gallery-query";
import { loadSupabase } from "@/lib/supabase/lazy";

interface SavedRecipesProps {
  kind: "bookmarks" | "likes";
}

/** The signed-in user's bookmarks or likes, most recently saved first. */
export function SavedRecipes({ kind }: SavedRecipesProps) {
  const t = useTranslations(kind);
  const tNav = useTranslations("nav");
  const { user, loading } = useUser();
  const { [kind]: savedIds, isLoaded } = useUserInteractions();
  const [list, setList] = useState<{
    ids: number[];
    recipes: GalleryRecipe[];
  } | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // The provider already loaded the IDs. Snapshot them once, so a card doesn't
  // vanish while someone toggles it.
  useEffect(() => {
    if (!isLoaded) {
      setList(null);
      return;
    }
    let cancelled = false;
    const ids = [...savedIds];
    setHasFailed(false);
    loadSupabase()
      .then((supabase) =>
        fetchRecipesByIds(supabase, ids.slice(0, GALLERY_PAGE_SIZE)),
      )
      .then((recipes) => {
        if (!cancelled) setList({ ids, recipes });
      })
      .catch(() => {
        if (!cancelled) setHasFailed(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, attempt]);

  if (!loading && !user) {
    return (
      <AuthPrompt
        title={t("authTitle")}
        description={t("authDescription")}
        next={`/${kind}`}
      />
    );
  }

  const Icon = kind === "bookmarks" ? Bookmark : Heart;

  return (
    <div className="container py-8 md:py-12">
      <div className="flex flex-col gap-6">
        <PageHeader title={t("title")} subtitle={t("subtitle")} />
        {hasFailed ? (
          <LoadError onRetry={() => setAttempt((n) => n + 1)} />
        ) : !list ? (
          <GalleryGridSkeleton count={6} />
        ) : list.ids.length > 0 ? (
          <GalleryGrid initialRecipes={list.recipes} recipeIds={list.ids} />
        ) : (
          <EmptyState
            title={t("empty")}
            icon={<Icon className="h-8 w-8" />}
            headingLevel={2}
            actions={<Button label={tNav("recipes")} href="/recipes" />}
          />
        )}
      </div>
    </div>
  );
}
