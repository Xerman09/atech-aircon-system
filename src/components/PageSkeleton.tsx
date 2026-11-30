export function PageSkeleton({ headingWidth = "w-56" }: { headingWidth?: string }) {
  return (
    <div aria-busy="true" aria-label="Loading page" className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 md:px-6">
      <div className="flex items-center justify-between border-b border-border pb-6">
        <div className={`skeleton h-8 ${headingWidth} rounded-md`} />
        <div className="skeleton h-11 w-28 rounded-lg" />
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="skeleton h-36 rounded-xl" />
        <div className="skeleton h-36 rounded-xl" />
        <div className="skeleton h-36 rounded-xl" />
      </div>
      <div className="skeleton h-52 rounded-xl" />
    </div>
  );
}
