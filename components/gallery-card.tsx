"use client";

import { memo } from "react";
import Image from "next/image";
import { CollectionPopover } from "@/components/collection-popover";
import { AppLink } from "@/components/app-link";
import { Bookmark, FolderPlus, Heart, Images } from "lucide-react";
import { UserAvatar } from "@/components/user-avatar";
import { useUserInteractions } from "@/contexts/user-interactions-context";
import { getAvatarUrl } from "@/lib/avatar";
import { getThumbnailUrl } from "@/lib/get-thumbnail-url";
import { useTranslations } from "next-intl";


export interface GalleryRecipe {
  id: number;
  user_id: string;
  simulation: string | null;
  thumbnail_path: string | null;
  blur_data_url: string | null;
  thumbnail_width: number | null;
  thumbnail_height: number | null;
  bookmark_count: number;
  like_count: number;
  camera_model: string | null;
  created_at: string | null;
  user_display_name: string | null;
  user_username: string | null;
  user_avatar_path: string | null;
  slug: string;
  photo_count: number;
}

export const GalleryCard = memo(function GalleryCard({
  recipe,
  priority = false,
}: {
  recipe: GalleryRecipe;
  /** Load the photo at once: for cards visible when the page opens. */
  priority?: boolean;
}) {
  const { bookmarks, likes, likeCounts, toggleBookmark, toggleLike } =
    useUserInteractions();
  const t = useTranslations("common");

  const src = recipe.thumbnail_width
    ? recipe.thumbnail_path
    : getThumbnailUrl(recipe.thumbnail_path);

  const avatarUrl = getAvatarUrl(recipe.user_avatar_path);
  const profileHref = `/u/${recipe.user_username ?? recipe.user_id}`;
  const displayName = recipe.user_username
    ? `@${recipe.user_username}`
    : recipe.user_display_name;
  const shownName = displayName ?? t("anonymous");
  const isLiked = likes.has(recipe.id);
  // The count comes from a cached page, which may predate the viewer's own like
  const likeCount = Math.max(
    likeCounts.get(recipe.id) ?? recipe.like_count,
    isLiked ? 1 : 0,
  );

  return (
    <div className="group relative overflow-hidden rounded-md">
      {/* Mobile: top bar with avatar + username */}
      <div className="flex items-center gap-2 py-2 sm:hidden">
        <AppLink href={profileHref} className="flex items-center gap-2">
          <UserAvatar src={avatarUrl} name={shownName} size={24} />
          <span className="text-xs font-medium">
            {shownName}
          </span>
        </AppLink>
      </div>

      {/* Image */}
      <div className="relative transition-transform duration-150 has-[[data-card-link]:active]:scale-[0.98] motion-reduce:transition-none">
        {src ? (
          <Image
            src={src}
            alt={recipe.simulation ?? "Recipe"}
            width={recipe.thumbnail_width ?? 300}
            height={recipe.thumbnail_height ?? 300}
            className="rounded-md w-full object-cover"
            style={
              recipe.thumbnail_width && recipe.thumbnail_height
                ? {
                    aspectRatio: `${recipe.thumbnail_width}/${recipe.thumbnail_height}`,
                  }
                : { aspectRatio: "1/1" }
            }
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority={priority}
            placeholder={recipe.blur_data_url ? "blur" : "empty"}
            blurDataURL={recipe.blur_data_url ?? undefined}
          />
        ) : (
          <div className="flex aspect-square items-center justify-center text-muted-foreground text-sm">
            {t("noImage")}
          </div>
        )}

        {/* Multi-photo badge */}
        {recipe.photo_count > 1 && (
          <div className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-md bg-black/50 px-1.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
            <Images className="h-3 w-3" />
            <span>{recipe.photo_count}</span>
          </div>
        )}

        {/* Invisible link covering the image area */}
        <AppLink
          href={`/recipes/${recipe.slug}-${recipe.id}`}
          data-card-link
          className="absolute inset-0 z-0"
          aria-label={recipe.simulation ?? t("viewRecipe")}
        />

        {/* Desktop hover overlay */}
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-black/60 via-transparent to-black/30 opacity-0 transition-opacity duration-200 sm:block sm:group-focus-within:opacity-100 sm:group-hover:opacity-100" />

        {/* Desktop hover: top-left avatar + username */}
        <div className="absolute left-3 top-3 z-10 hidden items-center gap-2 opacity-0 transition-opacity duration-200 sm:flex sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          <AppLink href={profileHref} className="flex items-center gap-2">
            <UserAvatar src={avatarUrl} name={shownName} size={28} />
            <span className="text-sm font-medium text-white drop-shadow-sm">
              {shownName}
            </span>
          </AppLink>
        </div>

        {/* Desktop hover: bottom-right like + bookmark + collection */}
        <div className="absolute bottom-3 right-3 z-10 hidden items-center gap-2 opacity-0 transition-opacity duration-200 sm:flex sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          <button
            onClick={(e) => toggleLike(recipe.id, e)}
            aria-label={t("like")}
            aria-pressed={isLiked}
            className="flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-xs text-white backdrop-blur-sm transition-colors hover:bg-black/60"
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                isLiked
                  ? "fill-red-500 text-red-500"
                  : "text-white"
              }`}
            />
            <span>{likeCount}</span>
          </button>
          <button
            onClick={(e) => toggleBookmark(recipe.id, e)}
            aria-label={t("bookmark")}
            className="rounded-full bg-black/40 p-1.5 backdrop-blur-sm transition-colors hover:bg-black/60"
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${
                bookmarks.has(recipe.id)
                  ? "fill-white text-white"
                  : "text-white"
              }`}
            />
          </button>
          <CollectionPopover recipeId={recipe.id} recipeThumbnailUrl={getThumbnailUrl(recipe.thumbnail_path, 64, !!recipe.thumbnail_width)}>
            <button aria-label={t("addToCollection")} className="rounded-full bg-black/40 p-1.5 backdrop-blur-sm transition-colors hover:bg-black/60">
              <FolderPlus className="h-3.5 w-3.5 text-white" />
            </button>
          </CollectionPopover>
        </div>
      </div>

      {/* Mobile: bottom bar with like + bookmark + collection */}
      <div className="flex items-center justify-between py-2 sm:hidden">
        <button
          onClick={(e) => toggleLike(recipe.id, e)}
          aria-label={t("like")}
          aria-pressed={isLiked}
          className="flex items-center gap-1 text-xs"
        >
          <Heart
            className={`h-4 w-4 ${
              isLiked
                ? "fill-red-500 text-red-500"
                : "text-muted-foreground"
            }`}
          />
          <span className="text-muted-foreground">
            {likeCount}
          </span>
        </button>
        <div className="flex items-center gap-2">
          <button onClick={(e) => toggleBookmark(recipe.id, e)} aria-label={t("bookmark")}>
            <Bookmark
              className={`h-4 w-4 ${
                bookmarks.has(recipe.id)
                  ? "fill-foreground text-foreground"
                  : "text-muted-foreground"
              }`}
            />
          </button>
          <CollectionPopover recipeId={recipe.id} recipeThumbnailUrl={getThumbnailUrl(recipe.thumbnail_path, 64, !!recipe.thumbnail_width)}>
            <button aria-label={t("addToCollection")}>
              <FolderPlus className="h-4 w-4 text-muted-foreground" />
            </button>
          </CollectionPopover>
        </div>
      </div>
    </div>
  );
});
