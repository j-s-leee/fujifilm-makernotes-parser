"use client";

import { CloudOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";

export function LoadError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("recipes");
  return (
    <EmptyState
      title={t("loadFailed")}
      icon={<CloudOff className="h-8 w-8" />}
      headingLevel={2}
      actions={<Button label={t("retry")} onClick={onRetry} />}
    />
  );
}
