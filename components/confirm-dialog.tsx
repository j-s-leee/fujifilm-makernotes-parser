"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { AppDialog } from "@/components/app-dialog";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  isLoading?: boolean;
  onConfirm: () => void;
}

/** Confirmation for deleting something. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  isLoading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const t = useTranslations("common");
  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      subtitle={description}
      purpose="form"
    >
      <HStack gap={2} justify="end">
        <Button
          label={t("cancel")}
          onClick={() => onOpenChange(false)}
          isDisabled={isLoading}
        />
        <Button
          label={t("delete")}
          variant="destructive"
          onClick={onConfirm}
          isLoading={isLoading}
        />
      </HStack>
    </AppDialog>
  );
}
