import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { DeleteObjectsCommand } from "@aws-sdk/client-s3";
import { r2, R2_BUCKET } from "@/lib/r2";

const PURGE_AFTER_DAYS = 30;
/** Recipes per run; a larger backlog continues on the next day's run. */
const MAX_RECIPES = 200;
/** DeleteObjects accepts at most 1000 keys per request. */
const R2_BATCH_SIZE = 1000;

/** The stored photo and the resized variants made by /api/upload. */
function toR2Keys(path: string): string[] {
  const baseName = path.replace(/\.[^.]+$/, "");
  return [path, `${baseName}_w64.webp`, `${baseName}_w480.webp`];
}

/** Permanently deletes recipes, and their photos, 30 days after deletion. */
// GET, because that is the only method Vercel Cron sends
export async function GET(request: NextRequest) {
  // Without the first check, an unset secret would accept "Bearer undefined"
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Use service role to bypass RLS
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - PURGE_AFTER_DAYS);

  const { data: recipes, error: fetchError } = await supabase
    .from("recipes")
    .select("id, thumbnail_path, recipe_photos(storage_path)")
    .not("deleted_at", "is", null)
    .lt("deleted_at", cutoff.toISOString())
    .order("deleted_at", { ascending: true })
    .limit(MAX_RECIPES);

  if (fetchError) {
    console.error("Purge: failed to fetch recipes:", fetchError);
    return NextResponse.json(
      { error: "Failed to fetch recipes" },
      { status: 500 },
    );
  }
  if (recipes.length === 0) {
    return NextResponse.json({ purged: 0, files: 0 });
  }

  const paths = recipes
    .flatMap((recipe) => [
      recipe.thumbnail_path as string | null,
      ...recipe.recipe_photos.map((photo) => photo.storage_path as string),
    ])
    // Legacy photos are full URLs, not keys in this bucket
    .filter((path): path is string => !!path && !path.startsWith("http"));
  const keys = [...new Set(paths.flatMap(toR2Keys))];

  // Files first: the rows are the only record of them, so if any file can't be
  // deleted the rows stay and the next run tries again.
  try {
    for (let i = 0; i < keys.length; i += R2_BATCH_SIZE) {
      const { Errors } = await r2.send(
        new DeleteObjectsCommand({
          Bucket: R2_BUCKET,
          Delete: {
            Objects: keys.slice(i, i + R2_BATCH_SIZE).map((Key) => ({ Key })),
            Quiet: true,
          },
        }),
      );
      if (Errors?.length) {
        throw new Error(
          `${Errors.length} files failed, first: ${Errors[0].Key} (${Errors[0].Code})`,
        );
      }
    }
  } catch (error) {
    console.error("Purge: failed to delete files:", error);
    return NextResponse.json(
      { error: "Failed to delete files" },
      { status: 500 },
    );
  }

  // CASCADE removes photos, bookmarks, likes, reports, collection items and
  // recommendation results
  const { error: deleteError } = await supabase
    .from("recipes")
    .delete()
    .in(
      "id",
      recipes.map((recipe) => recipe.id),
    );

  if (deleteError) {
    console.error("Purge: failed to delete recipes:", deleteError);
    return NextResponse.json(
      { error: "Failed to delete recipes" },
      { status: 500 },
    );
  }

  return NextResponse.json({ purged: recipes.length, files: keys.length });
}
