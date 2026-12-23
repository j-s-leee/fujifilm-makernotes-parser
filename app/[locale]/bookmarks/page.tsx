import { setRequestLocale } from "next-intl/server";
import { SavedRecipes } from "@/components/saved-recipes";

type Props = { params: Promise<{ locale: string }> };

export default async function BookmarksPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SavedRecipes kind="bookmarks" />;
}
