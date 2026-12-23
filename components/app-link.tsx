"use client";

import { type ComponentProps } from "react";
import { Link, useRouter } from "@/i18n/navigation";

type AppLinkProps = Omit<ComponentProps<typeof Link>, "prefetch">;

/**
 * Localized link that prefetches on hover, focus or touch instead of when it
 * scrolls into view. A gallery shows dozens of links, and prefetching them all
 * would cost a request (or a page render) each.
 */
export function AppLink({
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: AppLinkProps) {
  const router = useRouter();
  const { href } = props;

  const prefetch = () => {
    if (typeof href === "string" && href.startsWith("/")) router.prefetch(href);
  };

  return (
    <Link
      {...props}
      prefetch={false}
      onMouseEnter={(e) => {
        prefetch();
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        prefetch();
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        prefetch();
        onTouchStart?.(e);
      }}
    />
  );
}
