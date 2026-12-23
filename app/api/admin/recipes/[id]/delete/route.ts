import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  REVALIDATE_RECIPE_SELECT,
  revalidateRecipe,
  type RevalidatedRecipe,
} from "@/lib/revalidate";

export async function PATCH(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();

  if (!profile?.is_admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const recipeId = Number(id);

  if (Number.isNaN(recipeId)) {
    return NextResponse.json({ error: "Invalid recipe ID" }, { status: 400 });
  }

  // Fetch recipe metadata for revalidation before deleting
  const { data: recipe } = await supabase
    .from("recipes_with_stats")
    .select(REVALIDATE_RECIPE_SELECT)
    .eq("id", recipeId)
    .single();

  const { error } = await supabase
    .from("recipes")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", recipeId);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete recipe" },
      { status: 500 },
    );
  }

  if (recipe) {
    revalidateRecipe(recipe as RevalidatedRecipe);
  }

  return NextResponse.json({ success: true });
}
