import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { RecipesBrowser } from "@/components/recipes-browser";
import {
  isStringFujifilmSimulation,
  labelForFujifilmSimulation,
  type FujifilmSimulation,
} from "@/fujifilm/simulation";
import { fetchGalleryPage } from "@/lib/gallery-query";
import { getAlternates } from "@/lib/seo";
import { createStaticClient } from "@/lib/supabase/server";
import { unwrap } from "@/lib/supabase/unwrap";

// New and deleted recipes revalidate this page on demand. Filters run in the
// browser, so every filter shares this one cached page.
export const revalidate = 86400;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "recipes" });
  return {
    title: t("title"),
    description: t("metaDescription"),
    alternates: getAlternates("/recipes"),
    openGraph: {
      title: t("title"),
      description: t("metaDescription"),
    },
  };
}

export default async function RecipesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "recipes" });
  const supabase = createStaticClient();

  const [recipes, camerasResult, simulationsResult] = await Promise.all([
    fetchGalleryPage(supabase, {}),
    supabase
      .from("camera_models")
      .select("name, sensor_generation")
      .order("sensor_generation", { ascending: false })
      .order("name", { ascending: false }),
    supabase.from("simulations").select("slug"),
  ]);

  const cameras = (unwrap(camerasResult) ?? []).map((c) => ({
    name: c.name as string,
    sensor: c.sensor_generation as string,
  }));
  const simulations = (unwrap(simulationsResult) ?? [])
    .map((s) => s.slug as string)
    .filter(isStringFujifilmSimulation)
    .map((slug) => ({
      value: slug as string,
      label: labelForFujifilmSimulation(slug as FujifilmSimulation).large,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <div className="container py-8 md:py-12">
      <div className="flex flex-col gap-4">
        <PageHeader title={t("title")} />
        <RecipesBrowser
          initialRecipes={recipes}
          cameras={cameras}
          simulations={simulations}
        />
      </div>
    </div>
  );
}
