import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { RecommendHistoryDetail } from "@/components/recommend-history-detail";

interface HistoryDetailPageProps {
  params: Promise<{ id: string; locale: string }>;
}

// The page is an empty shell; the browser reads the user's own data
export function generateStaticParams() {
  return [];
}

export default async function HistoryDetailPage({
  params,
}: HistoryDetailPageProps) {
  const { id, locale } = await params;
  setRequestLocale(locale);
  if (!/^[1-9]\d{0,14}$/.test(id)) notFound();
  return <RecommendHistoryDetail id={Number(id)} />;
}
