import { CheckCircle2, CircleDot, Clock } from "lucide-react";

export type TicketStats = {
  open: number;
  inProgress: number;
  resolved: number;
};

type AdminStatsGridProps = {
  stats: TicketStats;
};

export function AdminStatsGrid({ stats }: AdminStatsGridProps) {
  const items = [
    {
      label: "Total Open",
      value: stats.open,
      description: "Menunggu ditangani",
      icon: CircleDot,
      iconClass: "border-amber-400/35 bg-amber-500/15 text-amber-200",
    },
    {
      label: "In Progress",
      value: stats.inProgress,
      description: "Sedang dikerjakan",
      icon: Clock,
      iconClass: "border-sky-400/35 bg-sky-500/15 text-sky-200",
    },
    {
      label: "Resolved",
      value: stats.resolved,
      description: "Telah diselesaikan",
      icon: CheckCircle2,
      iconClass: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
    },
  ] as const;

  return (
    <section
      aria-label="Ringkasan statistik tiket"
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="liquid-glass flex items-center justify-between gap-4 rounded-3xl p-5"
          >
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-wide text-muted uppercase">
                {item.label}
              </p>
              <p className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-muted/80">{item.description}</p>
            </div>
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${item.iconClass}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
        );
      })}
    </section>
  );
}
