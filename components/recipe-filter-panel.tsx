"use client";

import { useTranslations } from "next-intl";
import { Grid } from "@astryxdesign/core/Grid";
import { Selector } from "@astryxdesign/core/Selector";
import type {
  CameraOption,
  RecipeFilterValues,
  SimulationOption,
} from "@/components/recipe-filters";
import { SENSOR_GENERATIONS } from "@/fujifilm/cameras";

export interface RecipeFilterPanelProps {
  values: RecipeFilterValues;
  cameras: CameraOption[];
  simulations: SimulationOption[];
  onChange: (values: RecipeFilterValues) => void;
}

export function RecipeFilterPanel({
  values,
  cameras,
  simulations,
  onChange,
}: RecipeFilterPanelProps) {
  const t = useTranslations("filters");
  const cameraOptions = cameras
    .filter((c) => !values.sensor || c.sensor === values.sensor)
    .map((c) => c.name);

  const handleSensorChange = (sensor: string | null) => {
    const camera = cameras.find((c) => c.name === values.camera);
    onChange({
      ...values,
      sensor: sensor ?? undefined,
      // Drop a camera that the new sensor would exclude
      camera: sensor && camera?.sensor !== sensor ? undefined : values.camera,
    });
  };

  return (
    <Grid columns={{ minWidth: 200, max: 3 }} gap={3}>
      <Selector
        label={t("film")}
        placeholder={t("all")}
        options={simulations}
        value={values.simulation ?? null}
        onChange={(simulation) =>
          onChange({ ...values, simulation: simulation ?? undefined })
        }
        hasClear
        hasSearch
        searchPlaceholder={t("search")}
        width="100%"
      />
      <Selector
        label={t("sensor")}
        placeholder={t("all")}
        options={[...SENSOR_GENERATIONS]}
        value={values.sensor ?? null}
        onChange={handleSensorChange}
        hasClear
        width="100%"
      />
      <Selector
        label={t("camera")}
        placeholder={t("all")}
        options={cameraOptions}
        value={values.camera ?? null}
        onChange={(camera) =>
          onChange({ ...values, camera: camera ?? undefined })
        }
        hasClear
        hasSearch
        searchPlaceholder={t("search")}
        width="100%"
      />
    </Grid>
  );
}
