"use client";

import {
  AlertCircle,
  CheckCircle2,
  CircleDot,
  Clock,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useActionState, useState } from "react";
import {
  updateTicketStatus,
  type UpdateStatusActionState,
} from "@/app/actions/tickets";
import type { TicketStatus } from "@/types/database";

type TicketStatusControlProps = {
  ticketId: string;
  currentStatus: TicketStatus;
};

const INITIAL_STATE: UpdateStatusActionState = {};

const STATUS_BUTTONS: readonly {
  value: TicketStatus;
  label: string;
  activeClass: string;
  icon: typeof CircleDot;
}[] = [
  {
    value: "open",
    label: "Open",
    activeClass: "border-warning-border bg-warning-bg text-warning-text",
    icon: CircleDot,
  },
  {
    value: "in_progress",
    label: "In Progress",
    activeClass: "border-info-border bg-info-bg text-info-text",
    icon: Clock,
  },
  {
    value: "resolved",
    label: "Resolved",
    activeClass: "border-success-border bg-success-bg text-success-text",
    icon: CheckCircle2,
  },
];

export function TicketStatusControl({
  ticketId,
  currentStatus,
}: TicketStatusControlProps) {
  const [state, formAction, isPending] = useActionState(
    updateTicketStatus,
    INITIAL_STATE,
  );
  const [pendingTarget, setPendingTarget] = useState<TicketStatus | null>(null);

  return (
    <section
      aria-labelledby="admin-status-heading"
      className="border-t border-muted/15 pt-5"
    >
      <div className="mb-3 flex items-center gap-2">
        <ShieldCheck
          className="h-4 w-4 shrink-0 text-accent"
          aria-hidden="true"
        />
        <h2
          id="admin-status-heading"
          className="text-sm font-semibold tracking-tight text-foreground"
        >
          Kelola Status Tiket (Teknisi)
        </h2>
      </div>

      <form action={formAction} className="space-y-3">
        <input type="hidden" name="ticketId" value={ticketId} />

        <div
          role="group"
          aria-label="Ubah status tiket"
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
        >
          {STATUS_BUTTONS.map((option) => {
            const Icon = option.icon;
            const isActive = currentStatus === option.value;
            const isLoadingThis = isPending && pendingTarget === option.value;

            return (
              <button
                key={option.value}
                type="submit"
                name="status"
                value={option.value}
                onClick={() => setPendingTarget(option.value)}
                disabled={isPending || isActive}
                aria-pressed={isActive}
                className={
                  isActive
                    ? `inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-semibold ${option.activeClass}`
                    : "liquid-pill inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 px-4 text-sm font-medium text-muted transition hover:border-muted/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                }
              >
                {isLoadingThis ? (
                  <Loader2
                    className="h-4 w-4 shrink-0 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>

        <div aria-live="polite" aria-atomic="true" className="empty:hidden space-y-2">
          {state.error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-danger-icon"
                aria-hidden="true"
              />
              <span>{state.error}</span>
            </div>
          ) : null}

          {state.success && !state.error ? (
            <div
              role="status"
              className="flex items-start gap-2 rounded-2xl border border-success-border bg-success-bg px-4 py-3 text-sm text-success-text"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-success-icon"
                aria-hidden="true"
              />
              <span>{state.success}</span>
            </div>
          ) : null}
        </div>
      </form>
    </section>
  );
}
