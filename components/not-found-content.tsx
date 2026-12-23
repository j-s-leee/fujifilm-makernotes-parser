"use client";

import { FileQuestion } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { EmptyState } from "@astryxdesign/core/EmptyState";

export function NotFoundContent() {
  const t = useTranslations("notFound");
  return (
    <Center minHeight="60vh">
      <EmptyState
        title={t("title")}
        description={t("description")}
        icon={<FileQuestion className="h-8 w-8" />}
        headingLevel={1}
        actions={<Button label={t("backHome")} variant="primary" href="/" />}
      />
    </Center>
  );
}
