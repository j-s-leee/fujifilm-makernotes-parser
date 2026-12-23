"use server";

import { createClient } from "@/lib/supabase/server";
import {
  REVALIDATE_RECIPE_SELECT,
  revalidateCollectionPage,
  revalidateProfile,
  revalidateRecipe,
  type RevalidatedRecipe,
} from "@/lib/revalidate";

// Server actions are public endpoints: both check the session, so anonymous
// callers can't force pages to be regenerated.

/** Refresh cached pages after the signed-in user shares a recipe. */
export async function revalidateOnRecipeCreated(recipeId: number) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data } = await supabase
    .from("recipes_with_stats")
    .select(REVALIDATE_RECIPE_SELECT)
    .eq("id", recipeId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (data) revalidateRecipe(data as RevalidatedRecipe);
}

/** Refresh cached pages after the signed-in user creates, edits or deletes a collection. */
export async function revalidateOnCollectionChanged(collectionId: number) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !Number.isInteger(collectionId)) return;

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();
  revalidateCollectionPage(collectionId);
  revalidateProfile(user.id, profile?.username);
}
