import { revalidatePath } from "next/cache";
import { toSlug } from "@/lib/slug";
import { routing } from "@/i18n/routing";

/**
 * next-intl uses localePrefix "as-needed": the default locale (en) is requested
 * without a prefix (e.g. /u/x), but next-intl's middleware *rewrites* that
 * internally to /en/u/x to satisfy the [locale] route segment. A rewritten
 * route must be revalidated by its destination path, so every locale, including
 * the default, needs its prefixed path revalidated.
 */
function revalidateLocalizedPath(path: string) {
  for (const locale of routing.locales) {
    revalidatePath(path === "/" ? `/${locale}` : `/${locale}${path}`, "page");
  }
}

/** Profiles are reachable by both UUID and username. */
export function revalidateProfile(userId: string, ...usernames: (string | null | undefined)[]) {
  revalidateLocalizedPath(`/u/${userId}`);
  for (const username of usernames) {
    if (username) revalidateLocalizedPath(`/u/${username}`);
  }
}

export interface RevalidatedRecipe {
  id: number;
  slug: string | null;
  user_id: string;
  user_username: string | null;
  simulation: string | null;
  sensor_generation: string | null;
  camera_model: string | null;
  lens_model: string | null;
}

/** Columns of recipes_with_stats needed by revalidateRecipe. */
export const REVALIDATE_RECIPE_SELECT =
  "id, slug, user_id, user_username, simulation, sensor_generation, camera_model, lens_model";

/** Revalidate every page that lists or shows a recipe (created, deleted or restored). */
export function revalidateRecipe(recipe: RevalidatedRecipe) {
  revalidateLocalizedPath(`/recipes/${recipe.id}`);
  if (recipe.slug) {
    revalidateLocalizedPath(`/recipes/${recipe.slug}-${recipe.id}`);
  }
  revalidateLocalizedPath("/");
  revalidateLocalizedPath("/recipes");
  revalidateProfile(recipe.user_id, recipe.user_username);
  if (recipe.simulation) {
    revalidateLocalizedPath(`/recipes/simulation/${recipe.simulation}`);
  }
  if (recipe.sensor_generation) {
    revalidateLocalizedPath(`/recipes/sensor/${toSlug(recipe.sensor_generation)}`);
  }
  if (recipe.camera_model) {
    revalidateLocalizedPath(`/recipes/camera/${toSlug(recipe.camera_model)}`);
  }
  if (recipe.lens_model) {
    revalidateLocalizedPath(`/recipes/lens/${toSlug(recipe.lens_model)}`);
  }
}

export function revalidateCollectionPage(collectionId: number) {
  revalidateLocalizedPath(`/collections/${collectionId}`);
}

export function revalidateHome() {
  revalidateLocalizedPath("/");
}
