"use client";

import { LogIn } from "lucide-react";
import { useLocale } from "next-intl";
import { Center } from "@astryxdesign/core/Center";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { getPathname } from "@/i18n/navigation";

interface AuthPromptProps {
  title: string;
  description: string;
  /** Path to return to after signing in. */
  next?: string;
}

export function AuthPrompt({ title, description, next }: AuthPromptProps) {
  const locale = useLocale();
  return (
    <Center minHeight="50vh">
      <EmptyState
        title={title}
        description={description}
        icon={<LogIn className="h-8 w-8" />}
        headingLevel={1}
        actions={
          <GoogleSignInButton
            next={next && getPathname({ href: next, locale })}
          />
        }
      />
    </Center>
  );
}
