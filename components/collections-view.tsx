"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { FolderOpen, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { AuthPrompt } from "@/components/auth-prompt";
import { CollectionCard } from "@/components/collection-card";
import { PageHeader } from "@/components/page-header";
import { CollectionGridSkeleton } from "@/components/skeletons";
import { useCollections } from "@/contexts/collections-context";
import { useUser } from "@/hooks/use-user";
import { fetchCollectionCovers } from "@/lib/collection-covers";
import { loadSupabase } from "@/lib/supabase/lazy";

const CollectionCreateDialog = dynamic(
  () =>
    import("@/components/collection-create-dialog").then(
      (m) => m.CollectionCreateDialog,
    ),
  { ssr: false },
);

/** The signed-in user's collections. */
export function CollectionsView() {
  const t = useTranslations("collections");
  const { user, loading, profile } = useUser();
  const { collections, isLoaded } = useCollections();
  const [covers, setCovers] = useState<Map<number, string[]>>(new Map());
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const idKey = useMemo(
    () =>
      collections
        .map((c) => c.id)
        .sort((a, b) => a - b)
        .join(","),
    [collections],
  );
  useEffect(() => {
    if (!idKey) return;
    let cancelled = false;
    loadSupabase()
      .then((supabase) =>
        fetchCollectionCovers(supabase, idKey.split(",").map(Number)),
      )
      .then((next) => {
        if (!cancelled) setCovers(next);
      })
      .catch((error) => console.error("Failed to load covers:", error));
    return () => {
      cancelled = true;
    };
  }, [idKey]);

  if (!loading && !user) {
    return (
      <AuthPrompt
        title={t("authTitle")}
        description={t("authDescription")}
        next="/collections"
      />
    );
  }

  const createButton = (
    <Button
      label={t("new")}
      icon={<Plus className="h-4 w-4" />}
      variant="primary"
      size="sm"
      onClick={() => setIsCreateOpen(true)}
    />
  );

  return (
    <div className="container py-8 md:py-12">
      <div className="flex flex-col gap-6">
        <PageHeader
          title={t("title")}
          subtitle={t("subtitle")}
          actions={createButton}
        />
        {!isLoaded ? (
          <CollectionGridSkeleton />
        ) : collections.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {collections.map((c) => (
              <CollectionCard
                key={c.id}
                collection={{
                  ...c,
                  user_display_name: profile?.displayName ?? null,
                  user_username: profile?.username ?? null,
                }}
                coverImages={covers.get(c.id) ?? []}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={t("empty")}
            icon={<FolderOpen className="h-8 w-8" />}
            headingLevel={2}
            actions={createButton}
          />
        )}
      </div>
      {isCreateOpen && (
        <CollectionCreateDialog open onOpenChange={setIsCreateOpen} />
      )}
    </div>
  );
}
