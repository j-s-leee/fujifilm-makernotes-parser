"use client";

import { type ComponentProps, type ReactNode } from "react";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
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

/** The app's standard dialog: a fixed title and close button above a scrolling body. */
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
    >
      {/* Dialog clips its overflow, so LayoutContent has to do the scrolling */}
      <Layout
        header={
          <DialogHeader
            title={title}
            subtitle={subtitle}
            onOpenChange={onOpenChange}
          />
        }
        content={
          <LayoutContent>
            <VStack gap={4}>{children}</VStack>
          </LayoutContent>
        }
      />
    </Dialog>
  );
}
