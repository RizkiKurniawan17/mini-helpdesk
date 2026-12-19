import { ArrowLeft, Calendar, RefreshCw, User } from "lucide-react";
import Link from "next/link";
import {
  CategoryBadge,
  PriorityBadge,
  RoleBadge,
  StatusBadge,
} from "@/components/tickets/TicketBadges";
import { TicketStatusControl } from "@/components/tickets/TicketStatusControl";
import type { TicketWithAuthor } from "@/types/database";

type TicketDetailCardProps = {
  ticket: TicketWithAuthor;
  isAdmin: boolean;
};

const DATE_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function formatDeterministicDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }
  return `${DATE_FORMATTER.format(parsed)} WIB`;
}

export function TicketDetailCard({ ticket, isAdmin }: TicketDetailCardProps) {
  const authorName = ticket.profiles?.full_name ?? "Pengguna";

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/dashboard"
          className="liquid-pill inline-flex min-h-10 items-center gap-2 px-4 text-sm font-medium text-muted transition hover:border-muted/60 hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Kembali ke Dashboard</span>
        </Link>
      </div>

      <article className="liquid-glass space-y-6 rounded-3xl p-6 sm:p-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <CategoryBadge category={ticket.category} />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {ticket.title}
          </h1>
        </header>

        <dl className="grid grid-cols-1 gap-3 border-y border-muted/15 py-4 text-xs sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-muted/80">Pelapor</dt>
              <dd className="mt-0.5 flex flex-wrap items-center gap-1.5 font-medium text-foreground">
                <span className="truncate">{authorName}</span>
                {ticket.profiles ? (
                  <RoleBadge role={ticket.profiles.role} />
                ) : null}
              </dd>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Calendar
              className="h-4 w-4 shrink-0 text-muted"
              aria-hidden="true"
            />
            <div>
              <dt className="text-muted/80">Dibuat</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                <time dateTime={ticket.created_at}>
                  {formatDeterministicDate(ticket.created_at)}
                </time>
              </dd>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <RefreshCw
              className="h-4 w-4 shrink-0 text-muted"
              aria-hidden="true"
            />
            <div>
              <dt className="text-muted/80">Terakhir Diperbarui</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                <time dateTime={ticket.updated_at}>
                  {formatDeterministicDate(ticket.updated_at)}
                </time>
              </dd>
            </div>
          </div>
        </dl>

        <section aria-labelledby="ticket-desc-heading" className="space-y-2">
          <h2
            id="ticket-desc-heading"
            className="text-xs font-semibold tracking-wide text-muted uppercase"
          >
            Deskripsi Masalah
          </h2>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/95 sm:text-base">
            {ticket.description}
          </p>
        </section>

        {isAdmin ? (
          <TicketStatusControl
            ticketId={ticket.id}
            currentStatus={ticket.status}
          />
        ) : null}
      </article>
    </div>
  );
}
