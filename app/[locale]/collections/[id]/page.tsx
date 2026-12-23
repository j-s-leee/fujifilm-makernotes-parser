import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CollectionView } from "@/components/collection-view";
import { fetchCollectionDetail } from "@/lib/collection-query";
import { createStaticClient } from "@/lib/supabase/server";

interface CollectionPageProps {
  params: Promise<{ id: string; locale: string }>;
}

// Changes to a collection revalidate its page on demand
export const revalidate = 86400;

// Required for ISR on a dynamic segment: rendered on first visit, then cached
export function generateStaticParams() {
  return [];
}

// Reads as an anonymous visitor, so a private collection never enters the cache
const getPublicCollection = cache((id: number) =>
  fetchCollectionDetail(createStaticClient(), id),
);

function parseId(id: string): number | null {
  return /^[1-9]\d{0,14}$/.test(id) ? Number(id) : null;
}

export async function generateMetadata({
  params,
}: CollectionPageProps): Promise<Metadata> {
  const collectionId = parseId((await params).id);
  if (!collectionId) return {};

  const collection = await getPublicCollection(collectionId);
  if (!collection) return { robots: { index: false } };

  const title = collection.name;
  const description =
    collection.description || `${collection.item_count} recipes`;
  return {
    title,
    description,
    openGraph: { title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CollectionPage({ params }: CollectionPageProps) {
  const { id, locale } = await params;
  setRequestLocale(locale);
  const collectionId = parseId(id);
  if (!collectionId) notFound();

  return (
    <CollectionView
      id={collectionId}
      publicCollection={await getPublicCollection(collectionId)}
    />
  );
}
