"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Bookmark,
  Flag,
  FolderPlus,
  Heart,
  MoreHorizontal,
  Share2,
  Trash2,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { CollectionPopover } from "@/components/collection-popover";
import { AppLink } from "@/components/app-link";
import { LazyMenu } from "@/components/lazy-menu";
import type { CarouselPhoto } from "@/components/photo-carousel";
import {
  RecipeSettings,
  type RecipeSettingsRecipe,
} from "@/components/recipe-settings";
import { UserAvatar } from "@/components/user-avatar";
import { useUserInteractions } from "@/contexts/user-interactions-context";
import { useUser } from "@/hooks/use-user";
import { getThumbnailUrl } from "@/lib/get-thumbnail-url";
import { toSlug } from "@/lib/slug";
import { loadSupabase } from "@/lib/supabase/lazy";

// Rendered on the server too, but its animation code is only sent for recipes
// with more than one photo
const PhotoCarousel = dynamic(() =>
  import("@/components/photo-carousel").then((m) => m.PhotoCarousel),
);
const DeleteRecipeDialog = dynamic(
  () =>
    import("@/components/delete-recipe-dialog").then(
      (m) => m.DeleteRecipeDialog,
    ),
  { ssr: false },
);
const ReportRecipeDialog = dynamic(
  () =>
    import("@/components/report-recipe-dialog").then(
      (m) => m.ReportRecipeDialog,
    ),
  { ssr: false },
);

interface RecipeHeroProps {
  recipe: {
    id: number;
    simulation: string | null;
    thumbnail_path: string | null;
    blur_data_url: string | null;
    thumbnail_width: number | null;
    camera_model: string | null;
    lens_model: string | null;
    bookmark_count: number;
    like_count: number;
    slug: string;
  };
  settings: RecipeSettingsRecipe;
  sharer: {
    userId: string;
    displayName: string;
    username: string | null;
    avatarUrl: string | null;
  } | null;
  photos?: CarouselPhoto[];
}

export function RecipeHero({ recipe, settings, sharer, photos }: RecipeHeroProps) {
  const [bookmarkCount, setBookmarkCount] = useState(recipe.bookmark_count);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const { user } = useUser();
  const isOwner = user?.id === sharer?.userId;
  const t = useTranslations("recipeHero");
  const tCommon = useTranslations("common");
  const {
    bookmarks,
    likes,
    likeCounts,
    toggleBookmark,
    toggleLike,
    mergeLikeCounts,
  } = useUserInteractions();

  useEffect(() => {
    mergeLikeCounts([recipe]);
  }, [recipe, mergeLikeCounts]);

  // The page is cached, so signed-in users (who can change the counts and
  // would notice) get the current ones. Everyone else sees the cached values.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    loadSupabase()
      .then((supabase) =>
        supabase
          .from("recipes")
          .select("id, like_count, bookmark_count")
          .eq("id", recipe.id)
          .maybeSingle(),
      )
      .then(({ data }) => {
        if (cancelled || !data) return;
        mergeLikeCounts([data], true);
        setBookmarkCount(data.bookmark_count);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId, recipe.id, mergeLikeCounts]);

  // New images → pass path for loader; legacy → pass full R2 URL
  const thumbnailUrl = recipe.thumbnail_width
    ? recipe.thumbnail_path
    : getThumbnailUrl(recipe.thumbnail_path);
  const isBookmarked = bookmarks.has(recipe.id);
  const isLiked = likes.has(recipe.id);
  const likeCount = Math.max(
    likeCounts.get(recipe.id) ?? recipe.like_count,
    isLiked ? 1 : 0,
  );
  const sharerName = sharer
    ? sharer.username
      ? `@${sharer.username}`
      : sharer.displayName
    : tCommon("anonymous");

  const profileHref = sharer
    ? `/u/${sharer.username ?? sharer.userId}`
    : undefined;

  const handleShare = async () => {
    const url = `${window.location.origin}/recipes/${recipe.slug}-${recipe.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: recipe.simulation ?? "Recipe", url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success(tCommon("linkCopied"));
      }
    } catch {
      // The share sheet was dismissed
    }
  };

  const handleBookmark = async (e: React.MouseEvent) => {
    const wasBookmarked = isBookmarked;
    const isSaved = await toggleBookmark(recipe.id, e);
    if (isSaved) {
      setBookmarkCount((n) => Math.max(0, n + (wasBookmarked ? -1 : 1)));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Photo(s) */}
      {photos && photos.length > 1 ? (
        <PhotoCarousel photos={photos} />
      ) : thumbnailUrl ? (
        <div className="relative w-full overflow-hidden rounded-xl shadow-lg">
          <Image
            src={thumbnailUrl}
            alt={recipe.simulation ?? "Recipe photo"}
            width={600}
            height={600}
            className="w-full object-cover"
            sizes="(max-width: 600px) 100vw, 50vw"
            priority
            placeholder={recipe.blur_data_url ? "blur" : "empty"}
            blurDataURL={recipe.blur_data_url ?? undefined}
          />
        </div>
      ) : (
        <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-muted text-sm text-muted-foreground">
          {tCommon("noImage")}
        </div>
      )}

      <Card width="100%">
        <VStack gap={4}>
          <HStack justify="between" align="center" gap={2} wrap="wrap">
            {sharer && profileHref ? (
              <AppLink
                href={profileHref}
                className="flex min-w-0 items-center gap-2 text-sm font-medium hover:underline"
              >
                <UserAvatar
                  src={sharer.avatarUrl}
                  name={sharer.displayName}
                  size={32}
                />
                <span className="truncate">{sharerName}</span>
              </AppLink>
            ) : (
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <UserAvatar src={null} name={sharerName} size={32} />
                {t("byAnonymous")}
              </span>
            )}
            <HStack gap={0.5} align="center">
              <Button
                label={`${tCommon("like")} (${likeCount})`}
                variant="ghost"
                size="sm"
                icon={
                  <Heart
                    className={`h-4 w-4 ${isLiked ? "fill-red-500 text-red-500" : ""}`}
                  />
                }
                aria-pressed={isLiked}
                onClick={(e) => void toggleLike(recipe.id, e)}
              >
                {likeCount}
              </Button>
              <Button
                label={`${tCommon("bookmark")} (${bookmarkCount})`}
                variant="ghost"
                size="sm"
                icon={
                  <Bookmark
                    className={`h-4 w-4 ${isBookmarked ? "fill-current" : ""}`}
                  />
                }
                aria-pressed={isBookmarked}
                onClick={(e) => void handleBookmark(e)}
              >
                {bookmarkCount}
              </Button>
              <CollectionPopover
                recipeId={recipe.id}
                recipeThumbnailUrl={getThumbnailUrl(
                  recipe.thumbnail_path,
                  64,
                  !!recipe.thumbnail_width,
                )}
              >
                <IconButton
                  label={tCommon("addToCollection")}
                  icon={<FolderPlus className="h-4 w-4" />}
                  variant="ghost"
                  size="sm"
                />
              </CollectionPopover>
              <IconButton
                label={tCommon("share")}
                icon={<Share2 className="h-4 w-4" />}
                variant="ghost"
                size="sm"
                onClick={() => void handleShare()}
              />
              {user && (
                <LazyMenu
                  label={tCommon("moreOptions")}
                  icon={<MoreHorizontal className="h-4 w-4" />}
                  size="sm"
                  items={[
                    isOwner
                      ? {
                          label: t("delete"),
                          icon: <Trash2 className="h-4 w-4" />,
                          variant: "destructive",
                          onClick: () => setDeleteOpen(true),
                        }
                      : {
                          label: t("report"),
                          icon: <Flag className="h-4 w-4" />,
                          onClick: () => setReportOpen(true),
                        },
                  ]}
                />
              )}
            </HStack>
          </HStack>

          {(recipe.camera_model || recipe.lens_model) && (
            <HStack gap={2} wrap="wrap">
              {recipe.camera_model && (
                <Token
                  label={recipe.camera_model}
                  href={`/recipes/camera/${toSlug(recipe.camera_model)}`}
                />
              )}
              {recipe.lens_model && (
                <Token
                  label={recipe.lens_model}
                  href={`/recipes/lens/${toSlug(recipe.lens_model)}`}
                />
              )}
            </HStack>
          )}

          <Divider />
          <RecipeSettings recipe={settings} />
        </VStack>
      </Card>

      {deleteOpen && (
        <DeleteRecipeDialog
          recipeId={recipe.id}
          open
          onOpenChange={setDeleteOpen}
        />
      )}
      {reportOpen && (
        <ReportRecipeDialog
          recipeId={recipe.id}
          open
          onOpenChange={setReportOpen}
        />
      )}
    </div>
  );
}
