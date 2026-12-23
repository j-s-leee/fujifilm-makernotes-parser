"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { type ThemeProviderProps } from "next-themes";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "@/astryx-themes";

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  // Theme's default "system" mode inherits the color-scheme next-themes sets on <html>.
  return (
    <NextThemesProvider {...props}>
      <Theme theme={themes[defaultThemeSlug]}>{children}</Theme>
    </NextThemesProvider>
  );
}
