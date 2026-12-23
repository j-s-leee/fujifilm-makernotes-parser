"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useRouter } from "@/i18n/navigation";
import { toast } from "sonner";

interface DeleteRecipeDialogProps {
  recipeId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteRecipeDialog({
  recipeId,
  open,
  onOpenChange,
}: DeleteRecipeDialogProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const t = useTranslations("dialogs");
  const tCollections = useTranslations("collections");

  const handleDelete = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/recipes/${recipeId}/delete`, {
        method: "PATCH",
      });
      if (!res.ok) throw new Error(`Delete failed: ${res.status}`);
      router.push("/recipes");
      // Drop pages this tab already loaded that still list the recipe
      router.refresh();
    } catch {
      toast.error(tCollections("toggleError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("deleteTitle")}
      description={t("deleteDescription")}
      isLoading={loading}
      onConfirm={() => void handleDelete()}
    />
  );
}
