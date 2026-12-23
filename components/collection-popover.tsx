"use client";

import { type MouseEvent, type ReactNode, useState } from "react";
import dynamic from "next/dynamic";
import { useUserInteractions } from "@/contexts/user-interactions-context";
import { useUser } from "@/hooks/use-user";

const CollectionPickerDialog = dynamic(
  () =>
    import("@/components/collection-picker-dialog").then(
      (m) => m.CollectionPickerDialog,
    ),
  { ssr: false },
);

interface CollectionPopoverProps {
  recipeId: number;
  recipeThumbnailUrl?: string | null;
  /** The button that opens the picker. */
  children: ReactNode;
}

/** Opens the "add to collection" picker, or the login prompt if signed out. */
export function CollectionPopover({
  recipeId,
  recipeThumbnailUrl,
  children,
}: CollectionPopoverProps) {
  const { user } = useUser();
  const { promptLogin } = useUserInteractions();
  const [open, setOpen] = useState(false);

  const handleClick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (user) setOpen(true);
    else promptLogin("collections");
  };

  return (
    <>
      <span className="inline-flex" onClick={handleClick}>
        {children}
      </span>
      {open && (
        // React events bubble out of the dialog to the card around it
        <span className="contents" onClick={(e) => e.stopPropagation()}>
          <CollectionPickerDialog
            recipeId={recipeId}
            recipeThumbnailUrl={recipeThumbnailUrl}
            onClose={() => setOpen(false)}
          />
        </span>
      )}
    </>
  );
}
