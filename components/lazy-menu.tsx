"use client";

import { type ComponentType, type ReactNode, useState } from "react";
import { IconButton } from "@astryxdesign/core/IconButton";
import type { AppMenuProps } from "@/components/app-menu";

const loadMenu = () => import("@/components/app-menu").then((m) => m.AppMenu);

interface LazyMenuProps {
  label: string;
  icon: ReactNode;
  items: AppMenuProps["items"];
  size?: "sm" | "md" | "lg";
}

/**
 * Icon button that opens an Astryx DropdownMenu. The menu code (~200 KB with
 * its gesture and sheet engines) loads on first hover, focus or click.
 */
export function LazyMenu({ label, icon, items, size = "md" }: LazyMenuProps) {
  const [Menu, setMenu] = useState<ComponentType<AppMenuProps> | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (Menu) {
    return <Menu label={label} icon={icon} items={items} size={size} />;
  }

  return (
    <IconButton
      label={label}
      icon={icon}
      variant="ghost"
      size={size}
      isLoading={isLoading}
      aria-haspopup="menu"
      aria-expanded={false}
      onPointerEnter={() => void loadMenu().catch(() => {})}
      onFocus={() => void loadMenu().catch(() => {})}
      onClick={() => {
        setIsLoading(true);
        loadMenu()
          .then((component) => setMenu(() => component))
          .catch(() => setIsLoading(false));
      }}
    />
  );
}
