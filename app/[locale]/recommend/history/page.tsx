import { setRequestLocale } from "next-intl/server";
import { RecommendHistoryView } from "@/components/recommend-history-view";

type Props = { params: Promise<{ locale: string }> };

export default async function RecommendHistoryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <RecommendHistoryView />;
}
