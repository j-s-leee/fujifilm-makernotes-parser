import { setRequestLocale } from "next-intl/server";
import { MyRecipesRedirect } from "@/components/my-recipes-redirect";

type Props = { params: Promise<{ locale: string }> };

export default async function MyRecipesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MyRecipesRedirect />;
}
