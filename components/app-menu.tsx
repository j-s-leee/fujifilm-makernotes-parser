"use client";

import { type ReactNode, useEffect, useState } from "react";
import {
  DropdownMenu,
  type DropdownMenuOption,
} from "@astryxdesign/core/DropdownMenu";
import { IconButton } from "@astryxdesign/core/IconButton";

export interface AppMenuProps {
  label: string;
  icon: ReactNode;
  items: DropdownMenuOption[];
  size: "sm" | "md" | "lg";
}

/** Mounted by LazyMenu on the first click, so it opens right away. */
export function AppMenu({ label, icon, items, size }: AppMenuProps) {
  // Opening after mount (not with it) lets the menu move focus to its first row
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => setIsOpen(true), []);

  return (
    <DropdownMenu
      items={items}
      isMenuOpen={isOpen}
      onOpenChange={setIsOpen}
      alignment="end"
      menuWidth={160}
      renderTrigger={(props) => (
        <IconButton
          {...props}
          label={label}
          icon={icon}
          variant="ghost"
          size={size}
        />
      )}
    />
  );
}
