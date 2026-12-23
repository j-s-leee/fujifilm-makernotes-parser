"use client";

import { type FormEvent, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { AppDialog } from "@/components/app-dialog";
import {
  CollectionFields,
  type CollectionFieldValues,
} from "@/components/collection-fields";
import { type Collection, useCollections } from "@/contexts/collections-context";

const EMPTY: CollectionFieldValues = {
  name: "",
  description: "",
  isPublic: true,
};

interface CollectionCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (collection: Collection) => void;
}

export function CollectionCreateDialog({
  open,
  onOpenChange,
  onCreated,
}: CollectionCreateDialogProps) {
  const { createCollection } = useCollections();
  const t = useTranslations("collections");
  const [values, setValues] = useState(EMPTY);
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!values.name.trim() || creating) return;
    setCreating(true);
    const collection = await createCollection(
      values.name.trim(),
      values.description.trim() || undefined,
      values.isPublic,
    );
    setCreating(false);

    if (collection) {
      setValues(EMPTY);
      onOpenChange(false);
      onCreated?.(collection);
    }
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("newCollection")}
      purpose="form"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <CollectionFields values={values} onChange={setValues} />
        <Button
          label={creating ? t("creating") : t("createCollection")}
          variant="primary"
          type="submit"
          width="100%"
          isDisabled={!values.name.trim()}
          isLoading={creating}
        />
      </form>
    </AppDialog>
  );
}
