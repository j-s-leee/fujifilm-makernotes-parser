"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  Bookmark,
  BookOpen,
  FolderOpen,
  Heart,
  LogIn,
  LogOut,
  Menu,
  Newspaper,
  ScanLine,
  ScanSearch,
  SlidersHorizontal,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { AppLink } from "@/components/app-link";
import { LazyMenu } from "@/components/lazy-menu";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { ModeToggle } from "@/components/mode-toggle";
import type { LoginFeature } from "@/components/login-prompt-modal";
import { useUserInteractions } from "@/contexts/user-interactions-context";
import { useUser } from "@/hooks/use-user";
import { usePathname, useRouter } from "@/i18n/navigation";
import { loadSupabase } from "@/lib/supabase/lazy";

const loadUploadModal = () =>
  import("@/components/upload-recipe-modal").then((m) => m.UploadRecipeModal);
const UploadRecipeModal = dynamic(loadUploadModal, { ssr: false });
const preloadUploadModal = () => void loadUploadModal().catch(() => {});

interface NavItem {
  href: string;
  key: string;
  Icon: LucideIcon;
  /** Signed-out visitors get the login prompt for this feature instead. */
  requires?: LoginFeature;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/recipes", key: "recipes", Icon: SlidersHorizontal },
  { href: "/recommend", key: "recommend", Icon: ScanSearch },
  { href: "/bookmarks", key: "bookmarks", Icon: Bookmark, requires: "bookmarks" },
  { href: "/likes", key: "likes", Icon: Heart, requires: "likes" },
  { href: "/collections", key: "collections", Icon: FolderOpen, requires: "collections" },
  { href: "/changelog", key: "changelog", Icon: Newspaper },
  { href: "/guide", key: "guide", Icon: BookOpen },
];

export function Header() {
  const { user, loading, profile, profileLoaded } = useUser();
  const { promptLogin } = useUserInteractions();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("nav");
  const tUi = useTranslations("ui");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const displayName =
    profile?.displayName ?? profile?.username ?? t("profile");

  const renderNavItem = ({ href, key, Icon, requires }: NavItem, isMobile: boolean) => {
    const isCurrent = pathname === href || pathname.startsWith(`${href}/`);
    const needsLogin = !!requires && !user && !loading;
    const target = needsLogin
      ? { onClick: () => promptLogin(requires) }
      : { href };
    return (
      <Button
        key={href}
        label={t(key)}
        icon={<Icon className="h-4 w-4" />}
        variant={isCurrent ? "secondary" : "ghost"}
        size={isMobile ? "md" : "sm"}
        width={isMobile ? "100%" : undefined}
        aria-current={isCurrent ? "page" : undefined}
        className={isMobile ? "justify-start" : undefined}
        {...target}
      />
    );
  };

  const signOut = async () => {
    const supabase = await loadSupabase();
    await supabase.auth.signOut();
    router.push("/");
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex items-center justify-between gap-2 py-2">
          <div className="flex items-center gap-4">
            <AppLink href="/" className="flex shrink-0 items-center gap-2 p-1">
              <Image
                src="/logo/favicon-32x32.png"
                alt="film-simulation.site"
                width={20}
                height={20}
                unoptimized
              />
            </AppLink>
            <nav className="hidden items-center gap-1 lg:flex">
              {NAV_ITEMS.map((item) => renderNavItem(item, false))}
            </nav>
          </div>
          <div className="flex items-center gap-1">
            <span className="lg:hidden">
              <IconButton
                label={t("scan")}
                icon={<ScanLine className="h-4 w-4" />}
                variant="ghost"
                onPointerEnter={preloadUploadModal}
                onFocus={preloadUploadModal}
                onClick={() => setUploadModalOpen(true)}
              />
            </span>
            <span className="hidden lg:inline-flex">
              <Button
                label={t("scan")}
                icon={<ScanLine className="h-4 w-4" />}
                variant="ghost"
                size="sm"
                onPointerEnter={preloadUploadModal}
                onFocus={preloadUploadModal}
                onClick={() => setUploadModalOpen(true)}
              />
            </span>
            {loading ? null : user ? (
              profileLoaded ? (
                <LazyMenu
                  label={displayName}
                  icon={
                    <Avatar
                      src={profile?.avatarUrl ?? undefined}
                      name={displayName}
                      size={28}
                      tooltip={false}
                    />
                  }
                  items={[
                    {
                      label: t("profile"),
                      icon: <User className="h-4 w-4" />,
                      href: `/u/${profile?.username ?? user.id}`,
                    },
                    { type: "divider" },
                    {
                      label: t("signOut"),
                      icon: <LogOut className="h-4 w-4" />,
                      onClick: () => void signOut(),
                    },
                  ]}
                />
              ) : (
                <Skeleton width={28} height={28} radius="rounded" />
              )
            ) : (
              <Button
                label={t("signIn")}
                icon={<LogIn className="h-4 w-4" />}
                variant="ghost"
                size="sm"
                href="/login"
              />
            )}
            <LocaleSwitcher />
            <ModeToggle />
            <span className="lg:hidden">
              <IconButton
                label={tUi("toggleMenu")}
                icon={
                  mobileMenuOpen ? (
                    <X className="h-5 w-5" />
                  ) : (
                    <Menu className="h-5 w-5" />
                  )
                }
                variant="ghost"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav"
                onClick={() => {
                  if (!mobileMenuOpen) {
                    // These pages are static, so fetching them early is cheap
                    NAV_ITEMS.forEach(({ href }) => router.prefetch(href));
                  }
                  setMobileMenuOpen(!mobileMenuOpen);
                }}
              />
            </span>
          </div>
        </div>
        {mobileMenuOpen && (
          <nav
            id="mobile-nav"
            className="container flex flex-col gap-1 border-t border-border py-3 duration-200 animate-in fade-in slide-in-from-top-2 motion-reduce:animate-none lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            {NAV_ITEMS.map((item) => renderNavItem(item, true))}
          </nav>
        )}
      </header>

      {uploadModalOpen && (
        <UploadRecipeModal open onOpenChange={setUploadModalOpen} />
      )}
    </>
  );
}
