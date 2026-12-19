import { AlertCircle, Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  AdminStatsGrid,
  type TicketStats,
} from "@/components/dashboard/AdminStatsGrid";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { TicketFilters } from "@/components/dashboard/TicketFilters";
import { TicketList } from "@/components/dashboard/TicketList";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketAuthor,
  type TicketPriority,
  type TicketStatus,
  type TicketWithAuthor,
  type UserRole,
} from "@/types/database";

export type DashboardSearchParams = Record<
  string,
  string | string[] | undefined
>;

function getParam(params: DashboardSearchParams, key: string): string | undefined {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function parseStatus(value: string | undefined): TicketStatus | "all" {
  return value && (TICKET_STATUSES as readonly string[]).includes(value)
    ? (value as TicketStatus)
    : "all";
}

function parsePriority(value: string | undefined): TicketPriority | "all" {
  return value && (TICKET_PRIORITIES as readonly string[]).includes(value)
    ? (value as TicketPriority)
    : "all";
}

function normalizeAuthor(
  raw: TicketAuthor | TicketAuthor[] | null,
): TicketAuthor | null {
  if (!raw) return null;
  return Array.isArray(raw) ? (raw[0] ?? null) : raw;
}

export async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<DashboardSearchParams>;
}) {
  await connection();

  if (!isSupabaseConfigured()) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-12">
        <div
          role="alert"
          className="liquid-glass flex max-w-md items-start gap-3 rounded-3xl p-6 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" />
          <p>Konfigurasi Supabase belum diisi di <code>.env.local</code>.</p>
        </div>
      </main>
    );
  }

  const [resolvedParams, supabase] = await Promise.all([
    searchParams,
    createClient(),
  ]);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) console.error("[dashboard] profile error:", profileError);

  const role: UserRole = profile?.role === "admin" ? "admin" : "user";
  const isAdmin = role === "admin";
  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const fullName =
    profile?.full_name ?? (metaName || user.email?.split("@")[0] || "Pengguna");

  const activeStatus = parseStatus(getParam(resolvedParams, "status"));
  const activePriority = isAdmin
    ? parsePriority(getParam(resolvedParams, "priority"))
    : "all";

  let query = supabase
    .from("tickets")
    .select(
      "id, user_id, title, description, category, priority, status, created_at, updated_at, profiles(id, full_name, role)",
    )
    .order("created_at", { ascending: false });

  if (!isAdmin) {
    query = query.eq("user_id", user.id);
  }

  const { data: rawTickets, error: ticketsError } = await query;
  if (ticketsError) console.error("[dashboard] tickets error:", ticketsError);

  const allTickets: TicketWithAuthor[] = (rawTickets ?? []).map((row) => ({
    ...row,
    profiles: normalizeAuthor(row.profiles),
  }));

  const stats: TicketStats = allTickets.reduce<TicketStats>(
    (acc, ticket) => {
      if (ticket.status === "open") acc.open += 1;
      else if (ticket.status === "in_progress") acc.inProgress += 1;
      else acc.resolved += 1;
      return acc;
    },
    { open: 0, inProgress: 0, resolved: 0 },
  );

  const filteredTickets = allTickets.filter(
    (ticket) =>
      (activeStatus === "all" || ticket.status === activeStatus) &&
      (activePriority === "all" || ticket.priority === activePriority),
  );

  const hasActiveFilters = activeStatus !== "all" || activePriority !== "all";

  return (
    <div className="flex flex-1 flex-col">
      <DashboardHeader fullName={fullName} role={role} />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {isAdmin ? "Semua Tiket Helpdesk" : "Tiket Saya"}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {isAdmin
                ? "Pantau seluruh laporan kendala IT, perbarui progres pengerjaan, dan bantu pengguna."
                : "Lacak status keluhan IT Anda dan diskusikan penanganannya bersama teknisi."}
            </p>
          </div>

          {!isAdmin ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex min-h-11 shrink-0 cursor-not-allowed items-center justify-center gap-2 rounded-2xl bg-accent/80 px-5 text-sm font-semibold text-canvas opacity-80 shadow-lg shadow-black/25"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Buat Tiket Baru</span>
            </button>
          ) : null}
        </div>

        {isAdmin ? <AdminStatsGrid stats={stats} /> : null}

        <TicketFilters
          activeStatus={activeStatus}
          activePriority={activePriority}
          showPriorityFilter={isAdmin}
        />

        {ticketsError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-rose-950/55 px-4 py-3.5 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            <div className="space-y-1">
              <p>
                Gagal memuat daftar tiket. Pastikan tabel dan policy RLS di Supabase sudah aktif.
              </p>
              {process.env.NODE_ENV === "development" ? (
                <div className="space-y-0.5 font-mono text-xs text-rose-300/90">
                  <p>
                    ticketsError [{ticketsError.code ?? "UNKNOWN"}]: {ticketsError.message}
                  </p>
                  {profileError?.message ? (
                    <p>profileError: {profileError.message}</p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <TicketList
            tickets={filteredTickets}
            showAuthor={isAdmin}
            hasActiveFilters={hasActiveFilters}
          />
        )}
      </main>
    </div>
  );
}
