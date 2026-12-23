import { cache } from "react";
import type { Metadata } from "next";
import { createStaticClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { UserProfileHeader } from "@/components/user-profile-header";
import { GalleryGrid } from "@/components/gallery-grid";
import { CollectionCard } from "@/components/collection-card";
import { GALLERY_SELECT } from "@/lib/queries";
import { getAvatarUrl } from "@/lib/avatar";
import { fetchCollectionCovers } from "@/lib/collection-covers";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getAlternates } from "@/lib/seo";
import { unwrap } from "@/lib/supabase/unwrap";

// Profile, recipe and collection changes revalidate on demand
export const revalidate = 86400;

// Required for ISR on a dynamic segment: rendered on first visit, then cached
export function generateStaticParams() {
  return [];
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const getProfile = cache(async (identifier: string) => {
  const supabase = createStaticClient();
  const isUuid = UUID_REGEX.test(identifier);
  const result = await supabase
    .from("profiles")
    .select(
      "id, display_name, username, avatar_path, created_at, instagram_url, youtube_url, blog_url",
    )
    .eq(isUuid ? "id" : "username", identifier)
    .maybeSingle();
  return unwrap(result);
});

const getUserStats = cache(async (userId: string) => {
  const supabase = createStaticClient();
  const row = unwrap(
    await supabase.rpc("get_user_stats", { p_user_id: userId }),
  )?.[0];
  return {
    recipeCount: Number(row?.recipe_count ?? 0),
    totalLikes: Number(row?.total_likes ?? 0),
    totalBookmarks: Number(row?.total_bookmarks ?? 0),
    followerCount: Number(row?.follower_count ?? 0),
    followingCount: Number(row?.following_count ?? 0),
  };
});

interface UserProfilePageProps {
  params: Promise<{ identifier: string; locale: string }>;
}

export async function generateMetadata({
  params,
}: UserProfilePageProps): Promise<Metadata> {
  const { identifier } = await params;
  const profile = await getProfile(identifier);
  if (!profile) return {};

  const displayName = profile.display_name ?? profile.username ?? "User";
  const title = profile.username
    ? `${displayName} (@${profile.username})`
    : displayName;

  const image = getAvatarUrl(profile.avatar_path);

  const stats = await getUserStats(profile.id);
  const description = `${stats.recipeCount} recipes shared on film-simulation.site`;

  const profilePath = profile.username ? `/u/${profile.username}` : `/u/${identifier}`;

  return {
    title,
    description,
    alternates: getAlternates(profilePath),
    openGraph: {
      title,
      description,
      ...(image && { images: [{ url: image }] }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image && { images: [image] }),
    },
  };
}

export default async function UserProfilePage({ params }: UserProfilePageProps) {
  const { identifier, locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "userProfile" });
  const profile = await getProfile(identifier);
  if (!profile) notFound();

  const supabase = createStaticClient();

  const [userStats, recipesResult, collectionsResult] =
    await Promise.all([
      getUserStats(profile.id),
      supabase
        .from("recipes_with_stats")
        .select(GALLERY_SELECT)
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(24),
      supabase
        .from("collections")
        .select("id, name, description, is_public, item_count")
        .eq("user_id", profile.id)
        .eq("is_public", true)
        .order("updated_at", { ascending: false })
        .limit(12),
    ]);

  const avatarUrl = getAvatarUrl(profile.avatar_path);

  const typedRecipes = (unwrap(recipesResult) ?? []) as Parameters<typeof GalleryGrid>[0]["initialRecipes"];

  const typedCollections = unwrap(collectionsResult) ?? [];
  const collectionCovers = await fetchCollectionCovers(
    supabase,
    typedCollections.map((c) => c.id),
  );

  return (
    <div className="container py-8 md:py-12">
      <div className="flex flex-col gap-8">
        <UserProfileHeader
          profile={{
            id: profile.id,
            displayName: profile.display_name,
            username: profile.username,
            avatarUrl,
            instagramUrl: profile.instagram_url,
            youtubeUrl: profile.youtube_url,
            blogUrl: profile.blog_url,
          }}
          stats={{
            recipeCount: userStats.recipeCount,
            totalLikes: userStats.totalLikes,
            totalBookmarks: userStats.totalBookmarks,
            followerCount: userStats.followerCount,
            followingCount: userStats.followingCount,
            joinedAt: profile.created_at,
          }}
        />

        {/* Collections */}
        {typedCollections.length > 0 && (
          <div className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">{t("collectionsTitle")}</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {typedCollections.map((c) => (
                <CollectionCard
                  key={c.id}
                  collection={{
                    ...c,
                    user_display_name: profile.display_name,
                    user_username: profile.username,
                  }}
                  coverImages={collectionCovers.get(c.id) ?? []}
                />
              ))}
            </div>
          </div>
        )}

        {/* Recipes */}
        {typedRecipes.length > 0 ? (
          <GalleryGrid
            initialRecipes={typedRecipes}
            userId={profile.id}
          />
        ) : (
          <p className="text-center text-sm text-muted-foreground py-20">
            {t("noRecipes")}
          </p>
        )}
      </div>
    </div>
  );
}
