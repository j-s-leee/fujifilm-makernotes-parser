"use client";

import { type FormEvent, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { AppDialog } from "@/components/app-dialog";
import { CollectionFields } from "@/components/collection-fields";
import { useCollections } from "@/contexts/collections-context";
import { revalidateOnCollectionChanged } from "@/lib/actions/revalidate";
import type { CollectionDetail } from "@/lib/collection-query";
import { loadSupabase } from "@/lib/supabase/lazy";

interface CollectionEditDialogProps {
  collection: CollectionDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<void>;
}

export function CollectionEditDialog({
  collection,
  open,
  onOpenChange,
  onSaved,
}: CollectionEditDialogProps) {
  const { refreshCollections } = useCollections();
  const t = useTranslations("collections");
  const tCommon = useTranslations("common");
  const [values, setValues] = useState({
    name: collection.name,
    description: collection.description ?? "",
    isPublic: collection.is_public,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!values.name.trim() || saving) return;
    setSaving(true);
    try {
      const supabase = await loadSupabase();
      const { error } = await supabase
        .from("collections")
        .update({
          name: values.name.trim(),
          description: values.description.trim() || null,
          is_public: values.isPublic,
        })
        .eq("id", collection.id);
      if (error) throw error;
      // Wait: a collection just made private must leave the public cache
      await revalidateOnCollectionChanged(collection.id);
      void refreshCollections();
      await onSaved();
      onOpenChange(false);
    } catch {
      toast.error(t("updateFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={tCommon("edit")}
      purpose="form"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <CollectionFields values={values} onChange={setValues} />
        <Button
          label={saving ? tCommon("saving") : tCommon("save")}
          variant="primary"
          type="submit"
          width="100%"
          isDisabled={!values.name.trim()}
          isLoading={saving}
        />
      </form>
    </AppDialog>
  );
}
