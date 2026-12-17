// Skeleton UI used by loading.tsx files and <Suspense> fallbacks.
// Each skeleton has the same shape as the content it stands in for, so the
// page does not jump when the real content arrives (keeps CLS low).
// Server Components: pure markup, no JavaScript sent to the browser.

function Bar({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-zinc-200 ${className}`} />;
}

function SkeletonFrame({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Catalogue: heading, filter row, grid of court cards. */
export function CourtGridSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <SkeletonFrame label="Loading courts">
      <Bar className="h-8 w-56" />
      <div className="flex gap-2">
        <Bar className="h-9 w-28" />
        <Bar className="h-9 w-28" />
        <Bar className="h-9 w-28" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-3">
            <Bar className="aspect-video w-full" />
            <Bar className="h-5 w-3/4" />
            <Bar className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    </SkeletonFrame>
  );
}

/** Court or venue page: photo, title, details column, slot grid. */
export function DetailSkeleton() {
  return (
    <SkeletonFrame label="Loading details">
      <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
        <Bar className="aspect-video w-full" />
        <div className="flex flex-col gap-3">
          <Bar className="h-8 w-3/4" />
          <Bar className="h-4 w-1/2" />
          <Bar className="h-4 w-2/3" />
          <Bar className="h-10 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {Array.from({ length: 16 }, (_, i) => (
          <Bar key={i} className="h-10" />
        ))}
      </div>
    </SkeletonFrame>
  );
}

/** Dashboard pages: heading, stat tiles, table rows. */
export function DashboardSkeleton() {
  return (
    <SkeletonFrame label="Loading dashboard">
      <Bar className="h-8 w-48" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Bar key={i} className="h-24" />
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Bar key={i} className="h-12" />
        ))}
      </div>
    </SkeletonFrame>
  );
}

/** Help centre: heading and paragraphs. */
export function ArticleSkeleton() {
  return (
    <SkeletonFrame label="Loading article">
      <Bar className="h-4 w-32" />
      <Bar className="h-9 w-2/3" />
      <div className="flex max-w-2xl flex-col gap-2">
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-5/6" />
      </div>
    </SkeletonFrame>
  );
}

/** Auth card: title and form fields. */
export function FormSkeleton() {
  return (
    <SkeletonFrame label="Loading form">
      <Bar className="h-6 w-24" />
      <Bar className="h-10 w-full" />
      <Bar className="h-10 w-full" />
      <Bar className="h-10 w-full" />
    </SkeletonFrame>
  );
}
