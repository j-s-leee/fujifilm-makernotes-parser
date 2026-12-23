"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { GalleryGrid } from "@/components/gallery-grid";
import type { GalleryRecipe } from "@/components/gallery-card";
import { LoadError } from "@/components/load-error";
import {
  RecipeFilters,
  type CameraOption,
  type RecipeFilterValues,
  type SimulationOption,
} from "@/components/recipe-filters";
import { SENSOR_GENERATIONS, type SensorGeneration } from "@/fujifilm/cameras";
import { isStringFujifilmSimulation } from "@/fujifilm/simulation";
import { fetchGalleryPage } from "@/lib/gallery-query";
import { loadSupabase } from "@/lib/supabase/lazy";

interface RecipesBrowserProps {
  /** Newest recipes, rendered into the static page. */
  initialRecipes: GalleryRecipe[];
  cameras: CameraOption[];
  simulations: SimulationOption[];
}

const CACHE_TTL = 5 * 60 * 1000;
const resultCache = new Map<string, { at: number; recipes: GalleryRecipe[] }>();

function parseFilters(params: URLSearchParams): RecipeFilterValues {
  const simulation = params.get("simulation");
  const sensor = params.get("sensor");
  return {
    simulation:
      simulation && isStringFujifilmSimulation(simulation)
        ? simulation
        : undefined,
    sensor: SENSOR_GENERATIONS.includes(sensor as SensorGeneration)
      ? sensor!
      : undefined,
    camera: params.get("camera") || undefined,
    sort: params.get("sort") === "popular" ? "popular" : undefined,
  };
}

function toQueryString(filters: RecipeFilterValues): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  params.sort();
  return params.toString();
}

/** Reads the URL in its own Suspense boundary, so the page itself stays static. */
function FilterReader({ onChange }: { onChange: (query: string) => void }) {
  const searchParams = useSearchParams();
  const query = toQueryString(parseFilters(searchParams));
  useEffect(() => onChange(query), [query, onChange]);
  return null;
}

export function RecipesBrowser({
  initialRecipes,
  cameras,
  simulations,
}: RecipesBrowserProps) {
  const t = useTranslations("recipes");
  const [query, setQuery] = useState("");
  const [result, setResult] = useState({ query: "", recipes: initialRecipes });
  const [failedQuery, setFailedQuery] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const filters = useMemo(
    () => parseFilters(new URLSearchParams(query)),
    [query],
  );
  const resultFilters = useMemo(
    () => parseFilters(new URLSearchParams(result.query)),
    [result.query],
  );

  useEffect(() => {
    setFailedQuery(null);
    if (query === "") {
      setResult({ query, recipes: initialRecipes });
      return;
    }
    const cached = resultCache.get(query);
    if (cached && Date.now() - cached.at < CACHE_TTL) {
      setResult({ query, recipes: cached.recipes });
      return;
    }

    let cancelled = false;
    loadSupabase()
      .then((supabase) =>
        fetchGalleryPage(supabase, parseFilters(new URLSearchParams(query))),
      )
      .then((recipes) => {
        resultCache.set(query, { at: Date.now(), recipes });
        if (!cancelled) setResult({ query, recipes });
      })
      .catch((error) => {
        console.error("Failed to load recipes:", error);
        if (!cancelled) setFailedQuery(query);
      });
    return () => {
      cancelled = true;
    };
  }, [query, initialRecipes, attempt]);

  const handleChange = useCallback((next: RecipeFilterValues) => {
    const qs = toQueryString(next);
    // The page is the same for every filter, so only the URL changes. Next.js
    // syncs this with useSearchParams without a server request.
    window.history.pushState(
      null,
      "",
      `${window.location.pathname}${qs ? `?${qs}` : ""}`,
    );
  }, []);

  const isFailed = failedQuery === query;
  const isPending = result.query !== query && !isFailed;

  return (
    <>
      <Suspense fallback={null}>
        <FilterReader onChange={setQuery} />
      </Suspense>
      <RecipeFilters
        values={filters}
        cameras={cameras}
        simulations={simulations}
        onChange={handleChange}
        isPending={isPending}
      />
      <div
        aria-busy={isPending}
        className={`transition-opacity duration-200 ${
          isPending ? "pointer-events-none opacity-40" : ""
        }`}
      >
        {isFailed ? (
          <LoadError onRetry={() => setAttempt((n) => n + 1)} />
        ) : result.recipes.length > 0 ? (
          <GalleryGrid
            key={result.query}
            initialRecipes={result.recipes}
            {...resultFilters}
          />
        ) : (
          <EmptyState
            title={t("emptyTitle")}
            description={t("empty")}
            icon={<SearchX className="h-8 w-8" />}
            headingLevel={2}
            actions={
              result.query ? (
                <Button
                  label={t("clearFilters")}
                  onClick={() => handleChange({})}
                />
              ) : undefined
            }
          />
        )}
      </div>
    </>
  );
}
