"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { LoadError } from "@/components/load-error";
import { PageHeader } from "@/components/page-header";
import { PageSpinner } from "@/components/page-spinner";
import { UserAvatar } from "@/components/user-avatar";
import { clearCachedProfile } from "@/contexts/user-context";
import { toast } from "sonner";
import { useUser } from "@/hooks/use-user";
import { compressImageToThumbnail } from "@/lib/compress-image";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

export default function ProfilePage() {
  const { user, loading: userLoading } = useUser();
  const router = useRouter();
  const t = useTranslations("profile");
  const tCommon = useTranslations("common");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [instagramHandle, setInstagramHandle] = useState("");
  const [youtubeHandle, setYoutubeHandle] = useState("");
  const [blogUrl, setBlogUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasFailed, setHasFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setHasFailed(false);
    try {
      const res = await fetch("/api/profile");
      if (!res.ok) throw new Error(`Profile request failed: ${res.status}`);
      const data = await res.json();
      setDisplayName(data.display_name ?? "");
      setUsername(data.username ?? "");
      setAvatarUrl(data.avatar_url);
      setInstagramHandle(data.instagram_handle ?? "");
      setYoutubeHandle(data.youtube_handle ?? "");
      setBlogUrl(data.blog_url ?? "");
    } catch (error) {
      // Saving an empty form would wipe the profile, so don't show it
      console.error(error);
      setHasFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    loadProfile();
  }, [user, userLoading, router, loadProfile]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const formData = new FormData();
      formData.set("display_name", displayName);
      formData.set("username", username);
      formData.set("instagram_handle", instagramHandle);
      formData.set("youtube_handle", youtubeHandle);
      formData.set("blog_url", blogUrl);
      if (avatarFile) {
        const { blob, extension } = await compressImageToThumbnail(avatarFile, 256);
        formData.set("avatar", new File([blob], `avatar.${extension}`, { type: blob.type }));
      }

      const res = await fetch("/api/profile", {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        toast.success(t("profileUpdated"));
        clearCachedProfile();
        // Full reload to refresh header profile state (avatar, username, profile link)
        window.location.href = "/";
      } else {
        const data = await res.json();
        toast.error(data.error ?? t("updateFailed"));
      }
    } finally {
      setSaving(false);
    }
  }

  const previewSrc = avatarPreview ?? avatarUrl;
  if (hasFailed) return <LoadError onRetry={() => void loadProfile()} />;
  if (userLoading || loading) return <PageSpinner />;

  return (
    <div className="container py-8 md:py-12">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <PageHeader title={t("title")} />

        <div className="flex items-center gap-4">
          <UserAvatar
            src={previewSrc}
            name={displayName || username || "?"}
            size={96}
          />
          <Button
            label={t("changePhoto")}
            icon={<Camera className="h-4 w-4" />}
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            aria-label={t("changePhoto")}
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <TextInput
          label={t("displayName")}
          value={displayName}
          onChange={setDisplayName}
          placeholder={t("displayNamePlaceholder")}
          width="100%"
        />
        <TextInput
          label={t("username")}
          description={t("usernameHint", { username: username || "..." })}
          value={username}
          onChange={(value) =>
            setUsername(
              value
                .toLowerCase()
                .replace(/[^a-z0-9_]/g, "")
                .slice(0, 30),
            )
          }
          placeholder={t("usernamePlaceholder")}
          width="100%"
        />
        <TextInput
          label={t("instagramUrl")}
          description={t("instagramHint", { handle: instagramHandle || "..." })}
          value={instagramHandle}
          onChange={(value) => setInstagramHandle(value.trim().slice(0, 30))}
          placeholder={t("instagramPlaceholder")}
          width="100%"
        />
        <TextInput
          label={t("youtubeUrl")}
          description={t("youtubeHint", { handle: youtubeHandle || "..." })}
          value={youtubeHandle}
          onChange={(value) => setYoutubeHandle(value.trim().slice(0, 30))}
          placeholder={t("youtubePlaceholder")}
          width="100%"
        />
        <TextInput
          label={t("blogUrl")}
          type="url"
          value={blogUrl}
          onChange={(value) => setBlogUrl(value.slice(0, 290))}
          placeholder={t("blogPlaceholder")}
          width="100%"
        />
        <Button
          label={saving ? tCommon("saving") : tCommon("save")}
          variant="primary"
          width="100%"
          isLoading={saving}
          onClick={() => void handleSave()}
        />
      </div>
    </div>
  );
}
