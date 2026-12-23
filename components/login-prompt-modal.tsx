"use client";

import {
  Bookmark,
  Check,
  FolderOpen,
  Heart,
  ScanSearch,
  Upload,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { List, ListItem } from "@astryxdesign/core/List";
import { VStack } from "@astryxdesign/core/VStack";
import { AppDialog } from "@/components/app-dialog";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { getPathname } from "@/i18n/navigation";

export type LoginFeature =
  | "recommend"
  | "bookmarks"
  | "likes"
  | "upload"
  | "collections"
  | "follow";

const FEATURES: Record<
  LoginFeature,
  { Icon: LucideIcon; next: string; benefits: string[] }
> = {
  recommend: {
    Icon: ScanSearch,
    next: "/recommend",
    benefits: ["match", "ai", "discover"],
  },
  bookmarks: {
    Icon: Bookmark,
    next: "/bookmarks",
    benefits: ["collection", "quickAccess", "organize"],
  },
  likes: {
    Icon: Heart,
    next: "/likes",
    benefits: ["support", "track", "help"],
  },
  upload: {
    Icon: Upload,
    next: "/",
    benefits: ["share", "feedback", "portfolio"],
  },
  collections: {
    Icon: FolderOpen,
    next: "/collections",
    benefits: ["themed", "shareCommunity", "organize"],
  },
  follow: {
    Icon: UserPlus,
    next: "/",
    benefits: ["discover", "support", "connect"],
  },
};

interface LoginPromptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature: LoginFeature;
  /** Already localized path to return to; defaults to the feature's page. */
  next?: string;
}

export function LoginPromptModal({
  open,
  onOpenChange,
  feature,
  next,
}: LoginPromptModalProps) {
  const locale = useLocale();
  const t = useTranslations("loginPrompt");
  const { Icon, next: featurePath, benefits } = FEATURES[feature];

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={
        <span className="inline-flex items-center gap-2">
          <Icon className="h-5 w-5" />
          {t(`${feature}.title`)}
        </span>
      }
      subtitle={t(`${feature}.description`)}
    >
      <VStack gap={4}>
        <List>
          {benefits.map((key) => (
            <ListItem
              key={key}
              label={t(`${feature}.benefits.${key}`)}
              startContent={<Check className="h-4 w-4" />}
            />
          ))}
        </List>
        <GoogleSignInButton
          isFullWidth
          size="lg"
          next={next ?? getPathname({ href: featurePath, locale })}
        />
      </VStack>
    </AppDialog>
  );
}
