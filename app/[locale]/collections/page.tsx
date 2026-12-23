import { setRequestLocale } from "next-intl/server";
import { CollectionsView } from "@/components/collections-view";

type Props = { params: Promise<{ locale: string }> };

export default async function CollectionsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CollectionsView />;
}
