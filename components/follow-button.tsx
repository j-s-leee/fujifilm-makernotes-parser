"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { useUser } from "@/hooks/use-user";
import { getPathname, usePathname } from "@/i18n/navigation";
import { loadSupabase } from "@/lib/supabase/lazy";

const LoginPromptModal = dynamic(
  () =>
    import("@/components/login-prompt-modal").then((m) => m.LoginPromptModal),
  { ssr: false },
);

interface FollowButtonProps {
  targetUserId: string;
  onFollowChange?: (isFollowing: boolean) => void;
}

export function FollowButton({
  targetUserId,
  onFollowChange,
}: FollowButtonProps) {
  const { user, loading } = useUser();
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("userProfile");
  const tCollections = useTranslations("collections");
  const [isFollowing, setIsFollowing] = useState<boolean | null>(null);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const inflightRef = useRef(false);

  useEffect(() => {
    setIsFollowing(null);
    if (loading) return;
    if (!user) {
      setIsFollowing(false);
      return;
    }

    let cancelled = false;
    loadSupabase()
      .then((supabase) =>
        supabase
          .from("follows")
          .select("follower_id")
          .eq("follower_id", user.id)
          .eq("following_id", targetUserId)
          .maybeSingle(),
      )
      .then(({ data }) => {
        if (!cancelled) setIsFollowing(!!data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [user, loading, targetUserId]);

  async function handleClick() {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }

    if (inflightRef.current || isFollowing === null) return;
    inflightRef.current = true;

    const wasFollowing = isFollowing;
    setIsFollowing(!wasFollowing);
    onFollowChange?.(!wasFollowing);

    try {
      const supabase = await loadSupabase();
      const row = { follower_id: user.id, following_id: targetUserId };
      const { error } = wasFollowing
        ? await supabase.from("follows").delete().match(row)
        : await supabase.from("follows").insert(row);
      if (error) throw error;
    } catch {
      setIsFollowing(wasFollowing);
      onFollowChange?.(wasFollowing);
      toast.error(tCollections("toggleError"));
    } finally {
      inflightRef.current = false;
    }
  }

  return (
    <>
      <Button
        label={isFollowing ? t("unfollow") : t("follow")}
        variant={isFollowing ? "secondary" : "primary"}
        size="sm"
        isDisabled={isFollowing === null}
        aria-pressed={!!isFollowing}
        onClick={() => void handleClick()}
      />
      {loginPromptOpen && (
        <LoginPromptModal
          open
          onOpenChange={setLoginPromptOpen}
          feature="follow"
          next={getPathname({ href: pathname, locale })}
        />
      )}
    </>
  );
}
