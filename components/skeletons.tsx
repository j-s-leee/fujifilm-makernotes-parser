import { Skeleton } from "@/components/ui/skeleton";

/* ─── GalleryCard ─── */
export function GalleryCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-md">
      {/* Mobile top bar */}
      <div className="flex items-center gap-2 p-2 sm:hidden">
        <Skeleton className="h-6 w-6 rounded-full" />
        <Skeleton className="h-3 w-20" />
      </div>
      {/* Image placeholder */}
      <Skeleton className="aspect-[4/5] w-full rounded-none sm:rounded-md" />
      {/* Mobile bottom bar */}
      <div className="flex items-center gap-3 p-2 sm:hidden">
        <Skeleton className="h-4 w-4 rounded-full" />
        <Skeleton className="h-3 w-6" />
        <Skeleton className="ml-auto h-4 w-4 rounded-full" />
      </div>
    </div>
  );
}

/* ─── Collections ─── */
export function CollectionGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-xl border border-border bg-card"
        >
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <div className="flex flex-col gap-2 p-3">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── GalleryGrid ─── */
export function GalleryGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-4 sm:grid sm:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <GalleryCardSkeleton key={i} />
      ))}
    </div>
  );
}
