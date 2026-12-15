export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function ItemCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card bg-white shadow-card">
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-4/5" />
        <div className="flex items-center justify-between gap-4 pt-1">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    </div>
  );
}

export function ItemGridSkeleton({ count = 8, className = '' }) {
  return (
    <div
      className={`grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 ${className}`}
      role="status"
      aria-label="Loading items"
    >
      {Array.from({ length: count }).map((_, index) => (
        <ItemCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function CarouselSkeleton({ count = 5 }) {
  return (
    <div
      className="flex gap-4 overflow-hidden"
      role="status"
      aria-label="Loading recently added items"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="w-[230px] shrink-0 sm:w-[260px] lg:w-[calc((100%-64px)/5)] lg:min-w-[210px]"
        >
          <ItemCardSkeleton />
        </div>
      ))}
    </div>
  );
}

export function RequestListSkeleton({ count = 3 }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading requests">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-3xl border border-line bg-white p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row">
            <Skeleton className="h-24 w-full shrink-0 rounded-2xl sm:h-20 sm:w-24" />
            <div className="flex-1 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-8 w-full max-w-md rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div
      className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
      role="status"
      aria-label="Loading item"
    >
      <div className="space-y-5">
        <Skeleton className="aspect-[4/3] w-full rounded-3xl" />
        <Skeleton className="h-8 w-3/4" />
        <div className="flex gap-2">
          <Skeleton className="h-7 w-24 rounded-full" />
          <Skeleton className="h-7 w-24 rounded-full" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-20 w-full rounded-2xl" />
      </div>
      <div>
        <Skeleton className="h-[430px] w-full rounded-3xl" />
      </div>
    </div>
  );
}
