import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

// Same stack as `fontFamily.sans` in tailwind.config.ts. `--font-inter` is set
// on <html> by next/font in app/[locale]/layout.tsx.
const family = "var(--font-inter)";
const fallbacks =
  '"Pretendard Variable", Pretendard, system-ui, sans-serif';

export const filmSimulationTheme = defineTheme({
  name: "film-simulation",
  extends: neutralTheme,
  typography: {
    body: { family, fallbacks },
    heading: { family, fallbacks },
  },
});
