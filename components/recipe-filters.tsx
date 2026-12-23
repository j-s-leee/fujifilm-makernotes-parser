"use client";

import { type ComponentType, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Token } from "@astryxdesign/core/Token";
import { ToggleButtons } from "@/components/toggle-buttons";
import type { RecipeFilterPanelProps } from "@/components/recipe-filter-panel";

export interface RecipeFilterValues {
  simulation?: string;
  sensor?: string;
  camera?: string;
  sort?: string;
}
export interface CameraOption {
  name: string;
  sensor: string;
}
export interface SimulationOption {
  value: string;
  label: string;
}

interface RecipeFiltersProps {
  values: RecipeFilterValues;
  cameras: CameraOption[];
  simulations: SimulationOption[];
  onChange: (values: RecipeFilterValues) => void;
  isPending: boolean;
}

// The Selector code is large, so it loads when someone reaches for the filters
const loadPanel = () =>
  import("@/components/recipe-filter-panel").then((m) => m.RecipeFilterPanel);

export function RecipeFilters({
  values,
  cameras,
  simulations,
  onChange,
  isPending,
}: RecipeFiltersProps) {
  const t = useTranslations("filters");
  const [Panel, setPanel] =
    useState<ComponentType<RecipeFilterPanelProps> | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoadingPanel, setIsLoadingPanel] = useState(false);

  const togglePanel = () => {
    if (isOpen || Panel) {
      setIsOpen(!isOpen);
      return;
    }
    setIsLoadingPanel(true);
    loadPanel()
      .then((component) => {
        setPanel(() => component);
        setIsOpen(true);
      })
      .catch((error) => console.error("Failed to load filters:", error))
      .finally(() => setIsLoadingPanel(false));
  };

  const active: { key: keyof RecipeFilterValues; label: string }[] = [];
  if (values.simulation) {
    const option = simulations.find((s) => s.value === values.simulation);
    active.push({ key: "simulation", label: option?.label ?? values.simulation });
  }
  if (values.sensor) active.push({ key: "sensor", label: values.sensor });
  if (values.camera) active.push({ key: "camera", label: values.camera });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          label={t("filter")}
          icon={<SlidersHorizontal className="h-4 w-4" />}
          size="sm"
          isLoading={isPending || isLoadingPanel}
          aria-expanded={isOpen}
          onPointerEnter={() => void loadPanel().catch(() => {})}
          onFocus={() => void loadPanel().catch(() => {})}
          onClick={togglePanel}
        />
        {active.map(({ key, label }) => (
          <Token
            key={key}
            label={label}
            onRemove={() => onChange({ ...values, [key]: undefined })}
          />
        ))}
        {active.length > 1 && (
          <Button
            label={t("clearAll")}
            variant="ghost"
            size="sm"
            onClick={() => onChange({ sort: values.sort })}
          />
        )}
        <div className="ml-auto">
          <ToggleButtons
            label={t("sort")}
            value={values.sort === "popular" ? "popular" : "newest"}
            options={[
              { value: "newest", label: t("newest") },
              { value: "popular", label: t("popular") },
            ]}
            onChange={(sort) =>
              onChange({
                ...values,
                sort: sort === "popular" ? sort : undefined,
              })
            }
          />
        </div>
      </div>
      {isOpen && Panel && (
        <div className="duration-200 animate-in fade-in slide-in-from-top-1 motion-reduce:animate-none">
          <Panel
            values={values}
            cameras={cameras}
            simulations={simulations}
            onChange={onChange}
          />
        </div>
      )}
    </div>
  );
}
