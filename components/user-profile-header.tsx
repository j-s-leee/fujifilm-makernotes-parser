"use client";

import { useEffect, useState } from "react";
import { SiInstagram, SiYoutube } from "@icons-pack/react-simple-icons";
import { Globe, Pencil } from "lucide-react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { FollowButton } from "@/components/follow-button";
import { UserAvatar } from "@/components/user-avatar";
import { useUser } from "@/hooks/use-user";
import { loadSupabase } from "@/lib/supabase/lazy";

const FollowListModal = dynamic(
  () => import("@/components/follow-list-modal").then((m) => m.FollowListModal),
  { ssr: false },
);

interface UserProfileHeaderProps {
  profile: {
    id: string;
    displayName: string | null;
    username: string | null;
    avatarUrl: string | null;
    instagramUrl: string | null;
    youtubeUrl: string | null;
    blogUrl: string | null;
  };
  stats: {
    recipeCount: number;
    totalLikes: number;
    totalBookmarks: number;
    followerCount: number;
    followingCount: number;
    joinedAt: string;
  };
}

export function UserProfileHeader({ profile, stats }: UserProfileHeaderProps) {
  const { user } = useUser();
  const isOwner = user?.id === profile.id;
  const t = useTranslations("userProfile");
  const locale = useLocale();
  const [counts, setCounts] = useState(stats);
  const [listMode, setListMode] = useState<"followers" | "following" | null>(
    null,
  );

  // The page is cached. Signed-in users can change these numbers, so they get
  // the current ones.
  const viewerId = user?.id;
  useEffect(() => {
    if (!viewerId) return;
    let cancelled = false;
    loadSupabase()
      .then((supabase) =>
        supabase.rpc("get_user_stats", { p_user_id: profile.id }),
      )
      .then(({ data }) => {
        const row = data?.[0];
        if (cancelled || !row) return;
        setCounts((prev) => ({
          ...prev,
          recipeCount: Number(row.recipe_count ?? 0),
          totalLikes: Number(row.total_likes ?? 0),
          totalBookmarks: Number(row.total_bookmarks ?? 0),
          followerCount: Number(row.follower_count ?? 0),
          followingCount: Number(row.following_count ?? 0),
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [viewerId, profile.id]);

  const name = profile.displayName ?? profile.username ?? "User";
  const joinedDate = new Date(stats.joinedAt).toLocaleDateString(locale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  const snsLinks = (
    [
      profile.instagramUrl && {
        href: profile.instagramUrl,
        Icon: SiInstagram,
        label: t("viewInstagram"),
      },
      profile.youtubeUrl && {
        href: profile.youtubeUrl,
        Icon: SiYoutube,
        label: t("viewYoutube"),
      },
      profile.blogUrl && {
        href: profile.blogUrl,
        Icon: Globe,
        label: t("viewBlog"),
      },
    ] as const
  ).filter(
    (link): link is { href: string; Icon: typeof SiInstagram; label: string } =>
      !!link,
  );

  const totals = [
    { label: t("recipeCount", { count: counts.recipeCount }), value: counts.recipeCount },
    { label: t("likeCount", { count: counts.totalLikes }), value: counts.totalLikes },
    { label: t("bookmarkCount", { count: counts.totalBookmarks }), value: counts.totalBookmarks },
  ];

  return (
    <VStack gap={5}>
      <HStack gap={4} align="start">
        <UserAvatar src={profile.avatarUrl} name={name} size={72} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <HStack gap={1} align="center" wrap="wrap">
            <Heading level={1}>{name}</Heading>
            {snsLinks.map(({ href, Icon, label }) => (
              <IconButton
                key={href}
                label={label}
                icon={<Icon className="h-4 w-4" />}
                variant="ghost"
                size="sm"
                href={href}
                as="a"
                target="_blank"
                rel="noopener noreferrer"
              />
            ))}
          </HStack>
          {profile.username && (
            <Text as="p" color="secondary">
              @{profile.username}
            </Text>
          )}
          <Text as="p" type="supporting">
            {t("joined", { date: joinedDate })}
          </Text>
        </div>
        {isOwner ? (
          <Button
            label={t("editProfile")}
            icon={<Pencil className="h-4 w-4" />}
            size="sm"
            href="/profile"
          />
        ) : (
          <FollowButton
            targetUserId={profile.id}
            onFollowChange={(isFollowing) =>
              setCounts((prev) => ({
                ...prev,
                followerCount: Math.max(
                  0,
                  prev.followerCount + (isFollowing ? 1 : -1),
                ),
              }))
            }
          />
        )}
      </HStack>

      <HStack gap={5} align="center" wrap="wrap">
        {totals.map(({ label, value }) => (
          <Text key={label}>
            <Text weight="semibold" hasTabularNumbers>
              {value}
            </Text>{" "}
            {label}
          </Text>
        ))}
        <HStack gap={1}>
          <Button
            label={`${counts.followerCount} ${t("followers", { count: counts.followerCount })}`}
            variant="ghost"
            size="sm"
            onClick={() => setListMode("followers")}
          />
          <Button
            label={`${counts.followingCount} ${t("following", { count: counts.followingCount })}`}
            variant="ghost"
            size="sm"
            onClick={() => setListMode("following")}
          />
        </HStack>
      </HStack>

      {listMode && (
        <FollowListModal
          targetUserId={profile.id}
          initialMode={listMode}
          open
          onOpenChange={(open) => !open && setListMode(null)}
        />
      )}
    </VStack>
  );
}
