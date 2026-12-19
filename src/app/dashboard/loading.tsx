export default function DashboardLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat dashboard tiket"
      className="flex flex-1 flex-col"
    >
      <div className="px-4 pt-4 sm:px-6">
        <div className="liquid-glass mx-auto h-16 w-full max-w-5xl animate-pulse rounded-3xl" />
      </div>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="space-y-2">
          <div className="h-8 w-56 animate-pulse rounded-xl bg-surface/55" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-surface/40" />
        </div>
        <div className="liquid-glass h-20 w-full animate-pulse rounded-3xl" />
        <div className="grid grid-cols-1 gap-4">
          <div className="liquid-glass h-36 w-full animate-pulse rounded-3xl" />
          <div className="liquid-glass h-36 w-full animate-pulse rounded-3xl" />
        </div>
      </main>
    </div>
  );
}
