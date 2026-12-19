import { Filter } from "lucide-react";
import Link from "next/link";
import type { TicketPriority, TicketStatus } from "@/types/database";

type TicketFiltersProps = {
  activeStatus: TicketStatus | "all";
  activePriority: TicketPriority | "all";
  showPriorityFilter: boolean;
};

const STATUS_OPTIONS: readonly { value: TicketStatus | "all"; label: string }[] =
  [
    { value: "all", label: "Semua" },
    { value: "open", label: "Open" },
    { value: "in_progress", label: "In Progress" },
    { value: "resolved", label: "Resolved" },
  ];

const PRIORITY_OPTIONS: readonly {
  value: TicketPriority | "all";
  label: string;
}[] = [
  { value: "all", label: "Semua Prioritas" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

function buildFilterHref(
  status: TicketStatus | "all",
  priority: TicketPriority | "all",
): string {
  const params = new URLSearchParams();
  if (status !== "all") {
    params.set("status", status);
  }
  if (priority !== "all") {
    params.set("priority", priority);
  }
  const query = params.toString();
  return query ? `/dashboard?${query}` : "/dashboard";
}

export function TicketFilters({
  activeStatus,
  activePriority,
  showPriorityFilter,
}: TicketFiltersProps) {
  return (
    <search
      aria-label="Filter daftar tiket"
      className="liquid-glass rounded-3xl p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted uppercase">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Status</span>
          </span>
          {STATUS_OPTIONS.map((option) => {
            const isActive = activeStatus === option.value;
            return (
              <Link
                key={option.value}
                href={buildFilterHref(option.value, activePriority)}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "inline-flex min-h-9 items-center rounded-full bg-accent px-3.5 text-xs font-semibold text-canvas shadow-sm shadow-black/25 transition hover:bg-accent-hover"
                    : "liquid-pill inline-flex min-h-9 items-center px-3.5 text-xs font-medium text-muted transition hover:border-muted/55 hover:text-foreground"
                }
              >
                {option.label}
              </Link>
            );
          })}
        </div>

        {showPriorityFilter ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-muted/15 pt-3.5">
            <span className="mr-1 text-xs font-semibold tracking-wide text-muted uppercase">
              Prioritas
            </span>
            {PRIORITY_OPTIONS.map((option) => {
              const isActive = activePriority === option.value;
              return (
                <Link
                  key={option.value}
                  href={buildFilterHref(activeStatus, option.value)}
                  aria-current={isActive ? "page" : undefined}
                  className={
                    isActive
                      ? "inline-flex min-h-9 items-center rounded-full bg-accent px-3.5 text-xs font-semibold text-canvas shadow-sm shadow-black/25 transition hover:bg-accent-hover"
                      : "liquid-pill inline-flex min-h-9 items-center px-3.5 text-xs font-medium text-muted transition hover:border-muted/55 hover:text-foreground"
                  }
                >
                  {option.label}
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>
    </search>
  );
}
