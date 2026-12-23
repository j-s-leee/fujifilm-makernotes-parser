"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { LazyMenu } from "@/components/lazy-menu";

export function ModeToggle() {
  const { setTheme } = useTheme();
  const t = useTranslations("ui");

  return (
    <LazyMenu
      label={t("toggleTheme")}
      icon={
        <>
          <Sun className="h-4 w-4 dark:hidden" />
          <Moon className="hidden h-4 w-4 dark:block" />
        </>
      }
      items={[
        {
          label: t("light"),
          icon: <Sun className="h-4 w-4" />,
          onClick: () => setTheme("light"),
        },
        {
          label: t("dark"),
          icon: <Moon className="h-4 w-4" />,
          onClick: () => setTheme("dark"),
        },
        {
          label: t("system"),
          icon: <Monitor className="h-4 w-4" />,
          onClick: () => setTheme("system"),
        },
      ]}
    />
  );
}
