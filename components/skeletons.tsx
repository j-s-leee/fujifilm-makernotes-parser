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

/* ─── GalleryGrid ─── */
export function GalleryGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-4 sm:block sm:columns-2 sm:gap-4 lg:columns-3 [&>*]:sm:mb-4 [&>*]:sm:break-inside-avoid">
      {Array.from({ length: count }).map((_, i) => (
        <GalleryCardSkeleton key={i} />
      ))}
    </div>
  );
}
