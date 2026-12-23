"use client";

import { useLocale } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { usePathname, useRouter } from "@/i18n/navigation";

export function LocaleSwitcher() {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();

  return (
    <Button
      label={locale === "en" ? "한국어" : "English"}
      variant="ghost"
      size="sm"
      onClick={() => {
        // Keep filters in the URL when switching language
        router.replace(`${pathname}${window.location.search}`, {
          locale: locale === "en" ? "ko" : "en",
        });
      }}
    >
      {locale === "en" ? "한" : "EN"}
    </Button>
  );
}
