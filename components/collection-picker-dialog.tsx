"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, FolderOpen, Lock, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { List, ListItem } from "@astryxdesign/core/List";
import { Spinner } from "@astryxdesign/core/Spinner";
import { AppDialog } from "@/components/app-dialog";
import { CollectionCreateDialog } from "@/components/collection-create-dialog";
import { type Collection, useCollections } from "@/contexts/collections-context";
import { revalidateOnCollectionChanged } from "@/lib/actions/revalidate";
import { fetchCollectionCovers } from "@/lib/collection-covers";
import { createClient } from "@/lib/supabase/client";

interface CollectionPickerDialogProps {
  recipeId: number;
  recipeThumbnailUrl?: string | null;
  onClose: () => void;
}

/** Adds a recipe to the user's collections, or removes it from them. */
export function CollectionPickerDialog({
  recipeId,
  recipeThumbnailUrl,
  onClose,
}: CollectionPickerDialogProps) {
  const { collections, isLoaded, refreshCollections } = useCollections();
  const t = useTranslations("collections");
  const tCommon = useTranslations("common");
  const [addedIds, setAddedIds] = useState<Set<number> | null>(null);
  const [covers, setCovers] = useState<Map<number, string>>(new Map());
  const [countAdjustments, setCountAdjustments] = useState<Map<number, number>>(
    new Map(),
  );
  const [isCreating, setIsCreating] = useState(false);
  const inflightRef = useRef(new Set<number>());
  // Public collections whose cached page needs a refresh on close
  const changedRef = useRef(new Set<number>());

  // Once per opening, not again when a toggle refreshes the collections
  useEffect(() => {
    if (!isLoaded) return;
    let cancelled = false;
    const supabase = createClient();
    const ids = collections.map((c) => c.id);

    Promise.all([
      supabase
        .from("collection_items")
        .select("collection_id")
        .eq("recipe_id", recipeId)
        .in("collection_id", ids),
      fetchCollectionCovers(supabase, ids),
    ])
      .then(([membership, coverLists]) => {
        if (cancelled) return;
        if (membership.error) throw membership.error;
        setAddedIds(new Set(membership.data.map((d) => d.collection_id)));
        setCovers(
          new Map(
            [...coverLists]
              .filter(([, urls]) => urls.length > 0)
              .map(([id, urls]) => [id, urls[0]]),
          ),
        );
      })
      .catch(() => {
        if (cancelled) return;
        toast.error(t("toggleError"));
        onClose();
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, recipeId]);

  const handleClose = () => {
    for (const id of changedRef.current) {
      revalidateOnCollectionChanged(id).catch(() => {});
    }
    changedRef.current.clear();
    onClose();
  };

  const adjustCount = (id: number, delta: number) =>
    setCountAdjustments((prev) =>
      new Map(prev).set(id, (prev.get(id) ?? 0) + delta),
    );
  const setAdded = (id: number, isAdded: boolean) =>
    setAddedIds((prev) => {
      const next = new Set(prev);
      if (isAdded) next.add(id);
      else next.delete(id);
      return next;
    });

  const toggle = async (collection: Collection, shouldAdd: boolean) => {
    const { id, name } = collection;
    if (inflightRef.current.has(id)) return;
    inflightRef.current.add(id);
    setAdded(id, shouldAdd);
    adjustCount(id, shouldAdd ? 1 : -1);

    try {
      const supabase = createClient();
      const row = { collection_id: id, recipe_id: recipeId };
      const { error } = shouldAdd
        ? await supabase.from("collection_items").insert(row)
        : await supabase.from("collection_items").delete().match(row);
      if (error) throw error;

      if (shouldAdd && recipeThumbnailUrl) {
        setCovers((prev) => new Map(prev).set(id, recipeThumbnailUrl));
      }
      if (collection.is_public) changedRef.current.add(id);
      toast.success(
        shouldAdd ? t("addedTo", { name }) : t("removedFrom", { name }),
      );
      await refreshCollections();
      setCountAdjustments((prev) => {
        const next = new Map(prev);
        next.delete(id);
        return next;
      });
    } catch {
      setAdded(id, !shouldAdd);
      adjustCount(id, shouldAdd ? -1 : 1);
      toast.error(t("toggleError"));
    } finally {
      inflightRef.current.delete(id);
    }
  };

  if (isCreating) {
    return (
      <CollectionCreateDialog
        open
        onOpenChange={setIsCreating}
        onCreated={(collection) => void toggle(collection, true)}
      />
    );
  }

  return (
    <AppDialog
      open
      onOpenChange={(open) => !open && handleClose()}
      title={tCommon("addToCollection")}
      width={360}
    >
      {!addedIds ? (
        <Center minHeight={120}>
          <Spinner aria-label={tCommon("loading")} />
        </Center>
      ) : collections.length === 0 ? (
        <EmptyState title={t("noCollectionsYet")} isCompact />
      ) : (
        <List>
          {collections.map((c) => {
            const isAdded = addedIds.has(c.id);
            const cover = covers.get(c.id);
            return (
              <ListItem
                key={c.id}
                label={
                  <span className="inline-flex items-center gap-1">
                    {c.name}
                    {!c.is_public && (
                      <Lock className="h-3 w-3" aria-label={t("private")} />
                    )}
                  </span>
                }
                description={t("recipesCount", {
                  count: c.item_count + (countAdjustments.get(c.id) ?? 0),
                })}
                isSelected={isAdded}
                startContent={
                  <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded bg-muted">
                    {cover ? (
                      <Image
                        src={cover}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="36px"
                      />
                    ) : (
                      <FolderOpen className="h-4 w-4 text-muted-foreground" />
                    )}
                  </span>
                }
                endContent={
                  isAdded ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Plus className="h-4 w-4 text-muted-foreground" />
                  )
                }
                onClick={() => void toggle(c, !isAdded)}
              />
            );
          })}
        </List>
      )}
      <Button
        label={t("newCollection")}
        icon={<Plus className="h-4 w-4" />}
        width="100%"
        onClick={() => setIsCreating(true)}
      />
    </AppDialog>
  );
}
