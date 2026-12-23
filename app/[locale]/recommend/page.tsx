import { setRequestLocale } from "next-intl/server";
import { RecommendPageClient } from "@/components/recommend-page-client";

type Props = { params: Promise<{ locale: string }> };

export default async function RecommendPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <RecommendPageClient />;
}
