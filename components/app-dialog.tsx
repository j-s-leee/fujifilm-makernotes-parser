"use client";

import { type ComponentProps, type ReactNode } from "react";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { VStack } from "@astryxdesign/core/VStack";

interface AppDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  subtitle?: ReactNode;
  width?: number;
  purpose?: ComponentProps<typeof Dialog>["purpose"];
  children: ReactNode;
}

/** The app's standard dialog: title, close button and a padded body. */
export function AppDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  width = 400,
  purpose,
  children,
}: AppDialogProps) {
  return (
    <Dialog
      isOpen={open}
      onOpenChange={onOpenChange}
      width={width}
      maxHeight="85dvh"
      purpose={purpose}
      padding={0}
    >
      {/* DialogHeader adds the dialog's own padding again, so set it here once */}
      <VStack gap={4} padding={4}>
        <DialogHeader
          title={title}
          subtitle={subtitle}
          onOpenChange={onOpenChange}
        />
        {children}
      </VStack>
    </Dialog>
  );
}
