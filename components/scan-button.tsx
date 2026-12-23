"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ScanLine } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";

const UploadRecipeModal = dynamic(
  () =>
    import("@/components/upload-recipe-modal").then(
      (m) => m.UploadRecipeModal,
    ),
  { ssr: false },
);

interface ScanButtonProps {
  label: string;
  hint?: string;
}

export function ScanButton({ label, hint }: ScanButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="text-center">
      <Button
        label={label}
        icon={<ScanLine className="h-4 w-4" />}
        variant="primary"
        size="lg"
        onClick={() => setOpen(true)}
      />
      {hint && (
        <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
      )}
      {open && <UploadRecipeModal open onOpenChange={setOpen} />}
    </div>
  );
}
