import { Calendar, ChevronRight, Inbox, User } from "lucide-react";
import Link from "next/link";
import {
  CategoryBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/tickets/TicketBadges";
import type { TicketWithAuthor } from "@/types/database";

type TicketListProps = {
  tickets: TicketWithAuthor[];
  showAuthor: boolean;
  hasActiveFilters: boolean;
  animatedIds?: ReadonlySet<string>;
};

const DATE_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function formatTicketDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }
  return `${DATE_FORMATTER.format(parsed)} WIB`;
}

export function TicketList({
  tickets,
  showAuthor,
  hasActiveFilters,
  animatedIds,
}: TicketListProps) {
  if (tickets.length === 0) {
    return (
      <section
        aria-label="Daftar tiket kosong"
        className="liquid-glass flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center"
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-muted/25 bg-surface/45 text-muted">
          <Inbox className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
          {hasActiveFilters
            ? "Tidak ada tiket yang cocok"
            : "Belum ada tiket masuk"}
        </h2>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
          {hasActiveFilters
            ? "Coba ubah atau reset filter status dan prioritas untuk melihat tiket lainnya."
            : showAuthor
              ? "Saat ini belum ada laporan kendala IT dari pengguna."
              : "Anda belum mengirim laporan kendala IT. Gunakan tombol Buat Tiket Baru saat membutuhkan bantuan teknisi."}
        </p>
        {hasActiveFilters ? (
          <Link
            href="/dashboard"
            className="liquid-pill mt-5 inline-flex min-h-10 items-center px-4 text-sm font-medium text-foreground transition hover:border-muted/60 hover:bg-surface/65"
          >
            Reset semua filter
          </Link>
        ) : null}
      </section>
    );
  }

  return (
    <section aria-label="Daftar tiket">
      <ul role="list" className="grid grid-cols-1 gap-4">
        {tickets.map((ticket) => (
          <li
            key={ticket.id}
            className={animatedIds?.has(ticket.id) ? "comment-enter" : undefined}
          >
            <Link
              href={`/tickets/${ticket.id}`}
              className="group block rounded-3xl focus-visible:outline-offset-4"
            >
              <article className="liquid-glass rounded-3xl p-5 transition duration-200 group-hover:border-muted/45 group-hover:bg-surface/35 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={ticket.status} />
                      <PriorityBadge priority={ticket.priority} />
                      <CategoryBadge category={ticket.category} />
                    </div>

                    <h2 className="text-base font-semibold tracking-tight text-foreground transition-colors group-hover:text-muted sm:text-lg">
                      {ticket.title}
                    </h2>

                    <p className="line-clamp-2 text-sm leading-relaxed text-muted">
                      {ticket.description}
                    </p>
                  </div>

                  <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-muted/20 bg-surface/40 text-muted transition group-hover:translate-x-0.5 group-hover:border-muted/45 group-hover:text-foreground sm:flex">
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-muted/15 pt-3.5 text-xs text-muted">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    {showAuthor ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground/90">
                        <User
                          className="h-3.5 w-3.5 text-muted"
                          aria-hidden="true"
                        />
                        <span>{ticket.profiles?.full_name ?? "Pengguna"}</span>
                      </span>
                    ) : null}

                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <time dateTime={ticket.created_at}>
                        {formatTicketDate(ticket.created_at)}
                      </time>
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 font-medium text-foreground/90 transition-colors group-hover:text-foreground">
                    <span>Lihat detail</span>
                    <ChevronRight
                      className="h-3.5 w-3.5 sm:hidden"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </article>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
