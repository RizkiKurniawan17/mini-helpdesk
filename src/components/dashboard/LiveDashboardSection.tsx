"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import Link from "next/link";
import {
  AdminStatsGrid,
  type TicketStats,
} from "@/components/dashboard/AdminStatsGrid";
import { CreateTicketModal } from "@/components/dashboard/CreateTicketModal";
import { TicketFilters } from "@/components/dashboard/TicketFilters";
import { TicketList } from "@/components/dashboard/TicketList";
import {
  type LiveTicketStatus,
  useLiveTickets,
} from "@/components/dashboard/useLiveTickets";
import type {
  TicketPriority,
  TicketStatus,
  TicketWithAuthor,
} from "@/types/database";

type LiveDashboardSectionProps = {
  initialTickets: TicketWithAuthor[];
  initialError?: string;
  devErrorDetail?: string;
  isAdmin: boolean;
  activeStatus: TicketStatus | "all";
  activePriority: TicketPriority | "all";
};

const STATUS_META: Record<
  LiveTicketStatus,
  { label: string; dotClass: string }
> = {
  live: { label: "Live", dotClass: "bg-emerald-400" },
  paused: { label: "Jeda", dotClass: "bg-muted/70" },
  offline: { label: "Offline", dotClass: "bg-amber-400" },
  error: { label: "Sinkron ulang", dotClass: "bg-rose-400" },
  unauthorized: { label: "Sesi berakhir", dotClass: "bg-rose-400" },
};

export function LiveDashboardSection({
  initialTickets,
  initialError,
  devErrorDetail,
  isAdmin,
  activeStatus,
  activePriority,
}: LiveDashboardSectionProps) {
  const {
    tickets,
    liveStatus,
    isRefreshing,
    syncError,
    animatedIds,
    announcement,
    refreshNow,
    addLocalTicket,
    handleUnauthorized,
  } = useLiveTickets(initialTickets, initialError);

  const statusMeta = STATUS_META[liveStatus];

  const stats = tickets.reduce<TicketStats>(
    (acc, ticket) => {
      if (ticket.status === "open") acc.open += 1;
      else if (ticket.status === "in_progress") acc.inProgress += 1;
      else acc.resolved += 1;
      return acc;
    },
    { open: 0, inProgress: 0, resolved: 0 },
  );

  const filteredTickets = tickets.filter(
    (ticket) =>
      (activeStatus === "all" || ticket.status === activeStatus) &&
      (activePriority === "all" || ticket.priority === activePriority),
  );

  const hasActiveFilters = activeStatus !== "all" || activePriority !== "all";

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="visually-hidden"
      >
        {announcement}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {isAdmin ? "Semua Tiket Helpdesk" : "Tiket Saya"}
            </h1>
            <span className="liquid-pill inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-muted">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${statusMeta.dotClass}${liveStatus === "live" ? " motion-safe:animate-pulse" : ""}`}
              />
              <span>{statusMeta.label}</span>
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">
            {isAdmin
              ? "Pantau seluruh laporan kendala IT, perbarui progres pengerjaan, dan bantu pengguna."
              : "Lacak status keluhan IT Anda dan diskusikan penanganannya bersama teknisi."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={refreshNow}
            disabled={isRefreshing || liveStatus === "unauthorized"}
            aria-label="Muat ulang daftar tiket"
            className="liquid-pill inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center text-muted transition hover:border-muted/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4${isRefreshing ? " animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>

          {!isAdmin ? (
            <CreateTicketModal
              onTicketCreated={addLocalTicket}
              onUnauthorized={handleUnauthorized}
            />
          ) : null}
        </div>
      </div>

      {isAdmin ? <AdminStatsGrid stats={stats} /> : null}

      <TicketFilters
        activeStatus={activeStatus}
        activePriority={activePriority}
        showPriorityFilter={isAdmin}
      />

      {syncError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3.5 text-sm text-danger-text"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-danger-icon"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p>{syncError}</p>
              {devErrorDetail ? (
                <p className="font-mono text-xs text-danger-text/90">
                  {devErrorDetail}
                </p>
              ) : null}
            </div>
          </div>

          {liveStatus === "unauthorized" ? (
            <Link
              href="/login"
              className="inline-flex min-h-9 items-center rounded-xl border border-danger-border bg-danger-bg-strong px-3 text-xs font-semibold text-danger-text transition hover:opacity-90"
            >
              Masuk Kembali
            </Link>
          ) : null}
        </div>
      ) : null}

      <TicketList
        tickets={filteredTickets}
        showAuthor={isAdmin}
        hasActiveFilters={hasActiveFilters}
        animatedIds={animatedIds}
      />
    </>
  );
}
