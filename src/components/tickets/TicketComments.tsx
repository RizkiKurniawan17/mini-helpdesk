import { AlertCircle, MessageSquare } from "lucide-react";
import { RoleBadge } from "@/components/tickets/TicketBadges";
import { TicketCommentForm } from "@/components/tickets/TicketCommentForm";
import type { TicketCommentWithAuthor } from "@/types/database";

type TicketCommentsProps = {
  ticketId: string;
  currentUserId: string;
  comments: TicketCommentWithAuthor[];
  commentsError?: string;
};

const DATE_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function formatCommentDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }
  return `${DATE_FORMATTER.format(parsed)} WIB`;
}

export function TicketComments({
  ticketId,
  currentUserId,
  comments,
  commentsError,
}: TicketCommentsProps) {
  return (
    <section
      aria-labelledby="comments-heading"
      className="liquid-glass space-y-5 rounded-3xl p-6 sm:p-7"
    >
      <div className="flex items-center justify-between gap-3">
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

        <span className="liquid-pill px-3 py-1 text-xs font-medium text-muted tabular-nums">
          {comments.length} balasan
        </span>
      </div>

      {commentsError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-400/35 bg-rose-950/55 px-4 py-3 text-sm text-rose-200"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-300"
            aria-hidden="true"
          />
          <span>{commentsError}</span>
        </div>
      ) : comments.length === 0 ? (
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

            return (
              <li
                key={comment.id}
                className={
                  isTechnician
                    ? "rounded-2xl border border-accent/40 bg-surface/45 p-4 sm:p-5"
                    : "rounded-2xl border border-muted/20 bg-canvas/50 p-4 sm:p-5"
                }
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

      <TicketCommentForm ticketId={ticketId} />
    </section>
  );
}
