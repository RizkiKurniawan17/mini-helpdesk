"use client";

import { AlertCircle, MessageSquare, RefreshCw } from "lucide-react";
import Link from "next/link";
import { RoleBadge } from "@/components/tickets/TicketBadges";
import { TicketCommentForm } from "@/components/tickets/TicketCommentForm";
import {
  type LiveCommentStatus,
  useLiveComments,
} from "@/components/tickets/useLiveComments";
import type { TicketCommentWithAuthor } from "@/types/database";

type TicketCommentsProps = {
  ticketId: string;
  currentUserId: string;
  initialComments: TicketCommentWithAuthor[];
  initialCommentsError?: string;
};

const DATE_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

const STATUS_META: Record<
  LiveCommentStatus,
  { label: string; dotClass: string }
> = {
  live: { label: "Live", dotClass: "bg-emerald-400" },
  paused: { label: "Jeda", dotClass: "bg-muted/70" },
  offline: { label: "Offline", dotClass: "bg-amber-400" },
  error: { label: "Sinkron ulang", dotClass: "bg-rose-400" },
  unauthorized: { label: "Sesi berakhir", dotClass: "bg-rose-400" },
};

function formatCommentDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "-";
  return `${DATE_FORMATTER.format(parsed)} WIB`;
}

export function TicketComments({
  ticketId,
  currentUserId,
  initialComments,
  initialCommentsError,
}: TicketCommentsProps) {
  const {
    comments,
    liveStatus,
    isRefreshing,
    syncError,
    animatedIds,
    announcement,
    refreshNow,
    addLocalComment,
    handleUnauthorized,
  } = useLiveComments(ticketId, initialComments, initialCommentsError);

  const statusMeta = STATUS_META[liveStatus];

  return (
    <section
      aria-labelledby="comments-heading"
      className="liquid-glass space-y-5 rounded-3xl p-6 sm:p-7"
    >
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="visually-hidden"
      >
        {announcement}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MessageSquare
            className="h-5 w-5 shrink-0 text-accent"
            aria-hidden="true"
          />
          <h2
            id="comments-heading"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Diskusi &amp; Komentar
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="liquid-pill inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-muted">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${statusMeta.dotClass}${liveStatus === "live" ? " motion-safe:animate-pulse" : ""}`}
            />
            <span>{statusMeta.label}</span>
          </span>

          <span className="liquid-pill px-3 py-1 text-xs font-medium text-muted tabular-nums">
            {comments.length} balasan
          </span>

          <button
            type="button"
            onClick={refreshNow}
            disabled={isRefreshing || liveStatus === "unauthorized"}
            aria-label="Muat ulang komentar"
            className="liquid-pill inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-muted transition hover:border-muted/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4${isRefreshing ? " animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {syncError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-danger-icon"
              aria-hidden="true"
            />
            <span>{syncError}</span>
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

      {comments.length === 0 ? (
        <div className="rounded-2xl border border-muted/15 bg-canvas/40 px-5 py-8 text-center">
          <p className="text-sm font-medium text-foreground">
            Belum ada komentar
          </p>
          <p className="mt-1 text-xs text-muted">
            Mulai diskusi dengan mengirim pesan pertama di bawah ini.
          </p>
        </div>
      ) : (
        <ol role="list" className="space-y-3.5">
          {comments.map((comment) => {
            const isTechnician = comment.profiles?.role === "admin";
            const isOwn = comment.user_id === currentUserId;
            const authorName = comment.profiles?.full_name ?? "Pengguna";
            const isAnimated = animatedIds.has(comment.id);

            return (
              <li
                key={comment.id}
                className={`${
                  isTechnician
                    ? "rounded-2xl border border-accent/40 bg-surface/45 p-4 sm:p-5"
                    : "rounded-2xl border border-muted/20 bg-canvas/50 p-4 sm:p-5"
                }${isAnimated ? " comment-enter" : ""}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {authorName}
                    </span>
                    {isTechnician ? <RoleBadge role="admin" /> : null}
                    {isOwn ? (
                      <span className="rounded-full border border-muted/25 bg-surface/40 px-2 py-0.5 text-[11px] font-medium text-muted">
                        Anda
                      </span>
                    ) : null}
                  </div>

                  <time
                    dateTime={comment.created_at}
                    className="text-xs text-muted"
                  >
                    {formatCommentDate(comment.created_at)}
                  </time>
                </div>

                <p className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/95">
                  {comment.message}
                </p>
              </li>
            );
          })}
        </ol>
      )}

      <TicketCommentForm
        ticketId={ticketId}
        onCommentCreated={addLocalComment}
        onUnauthorized={handleUnauthorized}
      />
    </section>
  );
}
