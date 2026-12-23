"use client";

import { useState } from "react";
import { ScanLine } from "lucide-react";
import dynamic from "next/dynamic";
import { Button } from "@astryxdesign/core/Button";
import { useTranslations } from "next-intl";

// Its animations are a large download, so it loads when first opened
const FeatureCarousel = dynamic(
  () => import("@/components/feature-carousel").then((m) => m.FeatureCarousel),
  { ssr: false },
);

export function HeroSection({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("home.features");

  return (
    <div className="text-center break-keep [word-break:keep-all] animate-fade-in-up">
      {children}
      <div className="mt-4">
        <Button
          label={t("showFeatures")}
          icon={<ScanLine className="h-4 w-4" />}
          variant="primary"
          onClick={() => setOpen(true)}
        />
      </div>
      {open && <FeatureCarousel open onOpenChange={setOpen} />}
    </div>
  );
}
