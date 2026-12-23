"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Center } from "@astryxdesign/core/Center";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { List, ListItem } from "@astryxdesign/core/List";
import { Spinner } from "@astryxdesign/core/Spinner";
import { AppDialog } from "@/components/app-dialog";
import { ToggleButtons } from "@/components/toggle-buttons";
import { UserAvatar } from "@/components/user-avatar";
import { getAvatarUrl } from "@/lib/avatar";
import { createClient } from "@/lib/supabase/client";

type Mode = "followers" | "following";

interface FollowListModalProps {
  targetUserId: string;
  initialMode: Mode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ListedUser {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_path: string | null;
}

async function fetchUsers(targetUserId: string, mode: Mode) {
  const supabase = createClient();
  const [listed, filter] =
    mode === "followers"
      ? (["follower_id", "following_id"] as const)
      : (["following_id", "follower_id"] as const);

  const { data: rows } = await supabase
    .from("follows")
    .select("follower_id, following_id")
    .eq(filter, targetUserId)
    .order("created_at", { ascending: false })
    .limit(100);
  const ids = (rows ?? []).map((row) => row[listed] as string);
  if (ids.length === 0) return [];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, username, avatar_path")
    .in("id", ids);
  const byId = new Map((profiles ?? []).map((p) => [p.id, p as ListedUser]));
  return ids.map((id) => byId.get(id)).filter((p): p is ListedUser => !!p);
}

export function FollowListModal({
  targetUserId,
  initialMode,
  open,
  onOpenChange,
}: FollowListModalProps) {
  const t = useTranslations("userProfile");
  const [mode, setMode] = useState<Mode>(initialMode);
  const [lists, setLists] = useState<Partial<Record<Mode, ListedUser[]>>>({});
  const users = lists[mode];

  useEffect(() => {
    if (users) return;
    let cancelled = false;
    fetchUsers(targetUserId, mode)
      .catch(() => [])
      .then((next) => {
        if (!cancelled) setLists((prev) => ({ ...prev, [mode]: next }));
      });
    return () => {
      cancelled = true;
    };
  }, [mode, targetUserId, users]);

  const title = mode === "followers" ? t("followersTitle") : t("followingTitle");

  return (
    <AppDialog open={open} onOpenChange={onOpenChange} title={title}>
      <ToggleButtons
        label={title}
        value={mode}
        options={[
          { value: "followers", label: t("followersTitle") },
          { value: "following", label: t("followingTitle") },
        ]}
        onChange={setMode}
      />
      {!users ? (
        <Center minHeight={160}>
          <Spinner />
        </Center>
      ) : users.length === 0 ? (
        <EmptyState
          title={mode === "followers" ? t("noFollowers") : t("noFollowing")}
          isCompact
        />
      ) : (
        <List>
          {users.map((u) => {
            const name = u.username
              ? `@${u.username}`
              : (u.display_name ?? "User");
            return (
              <ListItem
                key={u.id}
                label={name}
                href={`/u/${u.username ?? u.id}`}
                onClick={() => onOpenChange(false)}
                startContent={
                  <UserAvatar
                    src={getAvatarUrl(u.avatar_path)}
                    name={name}
                    size={36}
                  />
                }
              />
            );
          })}
        </List>
      )}
    </AppDialog>
  );
}
