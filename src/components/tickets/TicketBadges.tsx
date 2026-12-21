import {
  AlertTriangle,
  AppWindow,
  ArrowDown,
  CheckCircle2,
  CircleDot,
  Clock,
  Cpu,
  Minus,
  ShieldCheck,
  User,
  UserCog,
  Wifi,
} from "lucide-react";
import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "@/types/database";

const STATUS_STYLES: Record<
  TicketStatus,
  { label: string; className: string }
> = {
  open: {
    label: "Open",
    className: "border-warning-border bg-warning-bg text-warning-text",
  },
  in_progress: {
    label: "In Progress",
    className: "border-info-border bg-info-bg text-info-text",
  },
  resolved: {
    label: "Resolved",
    className: "border-success-border bg-success-bg text-success-text",
  },
};

const PRIORITY_STYLES: Record<
  TicketPriority,
  { label: string; className: string }
> = {
  low: {
    label: "Low",
    className: "border-muted/30 bg-surface/45 text-muted",
  },
  medium: {
    label: "Medium",
    className: "border-warning-border bg-warning-bg text-warning-text",
  },
  high: {
    label: "High",
    className: "border-danger-border bg-danger-bg-strong text-danger-text",
  },
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  const { label, className } = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tracking-tight ${className}`}
    >
      {status === "open" ? (
        <CircleDot className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : status === "in_progress" ? (
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const { label, className } = PRIORITY_STYLES[priority];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold tracking-tight ${className}`}
    >
      {priority === "high" ? (
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : priority === "medium" ? (
        <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}

export function CategoryBadge({ category }: { category: TicketCategory }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-muted/25 bg-surface/45 px-2.5 py-1 text-xs font-medium text-foreground">
      {category === "Hardware" ? (
        <Cpu className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
      ) : category === "Software" ? (
        <AppWindow
          className="h-3.5 w-3.5 shrink-0 text-muted"
          aria-hidden="true"
        />
      ) : category === "Network" ? (
        <Wifi className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
      ) : (
        <UserCog
          className="h-3.5 w-3.5 shrink-0 text-muted"
          aria-hidden="true"
        />
      )}
      <span>{category}</span>
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  if (role === "admin") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-accent/60 bg-accent/25 px-2.5 py-0.5 text-xs font-semibold text-foreground">
        <ShieldCheck
          className="h-3.5 w-3.5 shrink-0 text-muted"
          aria-hidden="true"
        />
        <span>Teknisi</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-muted/30 bg-surface/50 px-2.5 py-0.5 text-xs font-medium text-muted">
      <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>User</span>
    </span>
  );
}
