"use client";

import { type ComponentProps, type ReactNode } from "react";
import { LinkProvider } from "@astryxdesign/core/Link";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { AppLink } from "@/components/app-link";

interface AstryxAppProvidersProps {
  locale: string;
  messages: ComponentProps<typeof InternationalizationProvider>["messages"];
  children: ReactNode;
}

/** Localized routing and built-in strings for Astryx components. */
export function AstryxAppProviders({
  locale,
  messages,
  children,
}: AstryxAppProvidersProps) {
  return (
    <InternationalizationProvider locale={locale} messages={messages}>
      <LinkProvider component={AppLink}>{children}</LinkProvider>
    </InternationalizationProvider>
  );
}
