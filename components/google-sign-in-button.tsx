"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { signInWithGoogle } from "@/lib/actions/auth";

interface GoogleSignInButtonProps {
  size?: "sm" | "md" | "lg";
  next?: string;
  isFullWidth?: boolean;
}

export function GoogleSignInButton({
  size = "md",
  next,
  isFullWidth = false,
}: GoogleSignInButtonProps) {
  const t = useTranslations("auth");

  return (
    <form action={signInWithGoogle} className={isFullWidth ? "w-full" : undefined}>
      {next && <input type="hidden" name="next" value={next} />}
      <Button
        label={t("continueWithGoogle")}
        variant="primary"
        size={size}
        type="submit"
        width={isFullWidth ? "100%" : undefined}
      />
    </form>
  );
}
