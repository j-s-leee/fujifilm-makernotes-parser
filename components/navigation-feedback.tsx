"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/** Hides the bar if a navigation never changes the path (redirect, offline). */
const GIVE_UP_MS = 10_000;

function isPageLink(event: MouseEvent): boolean {
  if (event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  const link =
    event.target instanceof Element ? event.target.closest("a") : null;
  if (!link?.href || link.hasAttribute("download")) return false;
  if (link.target && link.target !== "_self") return false;
  return (
    link.origin === window.location.origin &&
    link.pathname !== window.location.pathname
  );
}

/**
 * Shows a progress bar from the moment an internal link is clicked, then eases
 * the new page in. Next.js keeps the old page on screen until the new one has
 * arrived, which otherwise looks as if the click did nothing.
 */
export function NavigationFeedback() {
  const pathname = usePathname();
  const [isPending, setIsPending] = useState(false);
  const shownPathRef = useRef(pathname);
  const isHistoryRef = useRef(false);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      isHistoryRef.current = false;
      if (isPageLink(event)) setIsPending(true);
    };
    const onPopState = () => {
      isHistoryRef.current = true;
    };
    window.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  useEffect(() => {
    if (!isPending) return;
    const id = setTimeout(() => setIsPending(false), GIVE_UP_MS);
    return () => clearTimeout(id);
  }, [isPending]);

  useLayoutEffect(() => {
    if (shownPathRef.current === pathname) return;
    shownPathRef.current = pathname;
    setIsPending(false);

    // Back and forward show a page the visitor has just seen, and browsers
    // animate the swipe gesture themselves
    const isHistory = isHistoryRef.current;
    isHistoryRef.current = false;
    if (isHistory) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelector("main")?.animate(
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 230, easing: "cubic-bezier(0.24, 1, 0.4, 1)" },
    );
  }, [pathname]);

  if (!isPending) return null;
  return (
    <div
      aria-hidden
      data-navigation-progress
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 origin-left animate-nav-progress bg-foreground"
    />
  );
}
