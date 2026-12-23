"use client";

import { useTranslations } from "next-intl";
import { Center } from "@astryxdesign/core/Center";
import { Spinner } from "@astryxdesign/core/Spinner";

export function PageSpinner() {
  const t = useTranslations("common");
  return (
    <Center minHeight="40vh">
      <Spinner aria-label={t("loading")} />
    </Center>
  );
}
