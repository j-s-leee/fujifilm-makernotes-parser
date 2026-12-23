"use client";

import { type ReactNode, useState } from "react";
import {
  Check,
  Contrast,
  Copy,
  Diamond,
  Droplets,
  Film,
  Grip,
  Palette,
  Sparkle,
  Sun,
  SunMoon,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import {
  MetadataList,
  MetadataListItem,
} from "@astryxdesign/core/MetadataList";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { addSign } from "@/lib/utils";

export interface RecipeSettingsRecipe {
  id: number;
  simulation: string | null;
  sensor_generation: string | null;
  dynamic_range_development: number | null;
  grain_roughness: string | null;
  grain_size: string | null;
  color_chrome: string | null;
  color_chrome_fx_blue: string | null;
  wb_type: string | null;
  wb_color_temperature: number | null;
  wb_red: number | null;
  wb_blue: number | null;
  highlight: number | null;
  shadow: number | null;
  color: number | null;
  sharpness: number | null;
  noise_reduction: number | null;
  clarity: number | null;
  bw_adjustment: number | null;
  bw_magenta_green: number | null;
  slug: string;
}

interface SettingRow {
  key: string;
  Icon: LucideIcon;
  /** Plain text, used for copying and shown unless `display` is set. */
  text: string;
  display?: ReactNode;
}

function getRows(recipe: RecipeSettingsRecipe): SettingRow[] {
  const rows: SettingRow[] = [];
  const add = (key: string, Icon: LucideIcon, text: string | null, display?: ReactNode) => {
    if (text) rows.push({ key, Icon, text, display });
  };
  const signed = (value: number | null) =>
    value == null ? null : String(addSign(value));

  add("filmSimulation", Film, recipe.simulation);
  add(
    "dynamicRange",
    SunMoon,
    recipe.dynamic_range_development == null
      ? null
      : `DR${recipe.dynamic_range_development}`,
  );
  add(
    "grainEffect",
    Grip,
    [recipe.grain_roughness, recipe.grain_roughness && recipe.grain_size]
      .filter(Boolean)
      .join(", "),
  );
  add("colorChrome", Droplets, recipe.color_chrome);
  add("colorChromeFXBlue", Droplets, recipe.color_chrome_fx_blue);
  if (recipe.wb_type) {
    const red = addSign(recipe.wb_red ?? 0);
    const blue = addSign(recipe.wb_blue ?? 0);
    add(
      "whiteBalance",
      Sun,
      recipe.wb_color_temperature
        ? `${recipe.wb_color_temperature}K`
        : recipe.wb_type.replace("-", " "),
    );
    add(
      "wbShift",
      Sun,
      `R:${red} B:${blue}`,
      <HStack gap={2} justify="end">
        <Token label={`R ${red}`} color="red" size="sm" />
        <Token label={`B ${blue}`} color="blue" size="sm" />
      </HStack>,
    );
  }
  add("highlight", Contrast, signed(recipe.highlight));
  add("shadow", Contrast, signed(recipe.shadow));
  add("color", Palette, signed(recipe.color));
  add("sharpness", Diamond, signed(recipe.sharpness));
  add("noiseReduction", Waves, signed(recipe.noise_reduction));
  add("clarity", Sparkle, signed(recipe.clarity));
  add("bwAdjustment", Contrast, signed(recipe.bw_adjustment));
  add("bwMG", Contrast, signed(recipe.bw_magenta_green));
  return rows;
}

interface RecipeSettingsProps {
  recipe: RecipeSettingsRecipe;
  /** Adds the page link to the copied text; off for a recipe not shared yet. */
  hasLink?: boolean;
}

export function RecipeSettings({ recipe, hasLink = true }: RecipeSettingsProps) {
  const [copied, setCopied] = useState(false);
  const t = useTranslations("recipeSettings");
  const rows = getRows(recipe);

  const handleCopy = async () => {
    const lines = rows.map((row) => `${t(row.key)}: ${row.text}`);
    if (hasLink) {
      lines.push(
        "",
        `${window.location.origin}/recipes/${recipe.slug}-${recipe.id}`,
      );
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  return (
    <VStack gap={4}>
      <HStack justify="between" align="center" gap={2}>
        <Heading level={2}>{t("title")}</Heading>
        {recipe.sensor_generation && (
          <Token label={recipe.sensor_generation} size="sm" />
        )}
      </HStack>
      <MetadataList
        label={{ position: "start", width: "60%" }}
        // The row icons would otherwise push the values below the labels
        className="[&_dd]:content-center [&_dd]:text-right [&_dl]:items-center"
      >
        {rows.map(({ key, Icon, text, display }) => (
          <MetadataListItem
            key={key}
            label={t(key)}
            icon={<Icon className="h-4 w-4" />}
          >
            {display ?? text}
          </MetadataListItem>
        ))}
      </MetadataList>
      <Button
        label={copied ? t("copied") : t("copyRecipe")}
        icon={
          copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />
        }
        variant={hasLink ? "primary" : "secondary"}
        width="100%"
        onClick={() => void handleCopy()}
      />
    </VStack>
  );
}
