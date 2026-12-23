"use client";

import { useCallback, useEffect, useState } from "react";
import { FolderOpen } from "lucide-react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { CollectionHeader } from "@/components/collection-header";
import { GalleryGrid } from "@/components/gallery-grid";
import { LoadError } from "@/components/load-error";
import { NotFoundContent } from "@/components/not-found-content";
import { PageSpinner } from "@/components/page-spinner";
import { useUser } from "@/hooks/use-user";
import {
  fetchCollectionDetail,
  type CollectionDetail,
} from "@/lib/collection-query";
import { loadSupabase } from "@/lib/supabase/lazy";

interface CollectionViewProps {
  id: number;
  /** From the cached page; null if the collection is private or missing. */
  publicCollection: CollectionDetail | null;
}

export function CollectionView({ id, publicCollection }: CollectionViewProps) {
  const t = useTranslations("collections");
  const { user, loading } = useUser();
  const [live, setLive] = useState<{ collection: CollectionDetail | null } | null>(
    null,
  );
  const [hasFailed, setHasFailed] = useState(false);

  const collection = live ? live.collection : publicCollection;
  // Owners see their collection as it is now, private ones included
  const needsLive =
    !!user && (!publicCollection || publicCollection.user_id === user.id);

  const reload = useCallback(async () => {
    setHasFailed(false);
    try {
      const supabase = await loadSupabase();
      setLive({ collection: await fetchCollectionDetail(supabase, id) });
    } catch (error) {
      console.error("Failed to load collection:", error);
      setHasFailed(true);
    }
  }, [id]);

  useEffect(() => {
    if (needsLive) void reload();
  }, [needsLive, reload]);

  if (!collection) {
    if (hasFailed) return <LoadError onRetry={() => void reload()} />;
    if (loading || (needsLive && !live)) return <PageSpinner />;
    return <NotFoundContent />;
  }

  return (
    <div className="container py-8 md:py-12">
      <div className="flex flex-col gap-8">
        <CollectionHeader collection={collection} onChanged={reload} />
        {collection.recipeIds.length > 0 ? (
          <GalleryGrid
            key={collection.recipeIds.join()}
            initialRecipes={collection.recipes}
            recipeIds={collection.recipeIds}
          />
        ) : (
          <EmptyState
            title={t("emptyDetail")}
            icon={<FolderOpen className="h-8 w-8" />}
            headingLevel={2}
          />
        )}
      </div>
    </div>
  );
}
