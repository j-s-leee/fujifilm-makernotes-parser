import { notFound } from "next/navigation";

// Cache the 404 per path, so repeat hits on an unknown URL don't run a function
export const dynamic = "force-static";

export function generateStaticParams() {
  return [];
}

export default function CatchAllPage() {
  notFound();
}
