"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { AuthPrompt } from "@/components/auth-prompt";
import { PageSpinner } from "@/components/page-spinner";
import { useUser } from "@/hooks/use-user";
import { useRouter } from "@/i18n/navigation";

export function MyRecipesRedirect() {
  const t = useTranslations("myRecipes");
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace(`/u/${user.id}`);
  }, [user, router]);

  if (!loading && !user) {
    return (
      <AuthPrompt
        title={t("authTitle")}
        description={t("authDescription")}
        next="/my-recipes"
      />
    );
  }
  return <PageSpinner />;
}
