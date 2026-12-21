import { AlertCircle } from "lucide-react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { LiveDashboardSection } from "@/components/dashboard/LiveDashboardSection";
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

function normalizeAuthor(raw: TicketAuthor | TicketAuthor[] | null): TicketAuthor | null {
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
          className="liquid-glass flex max-w-md items-start gap-3 rounded-3xl p-6 text-sm text-danger-text"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-icon" aria-hidden="true" />
          <p>Konfigurasi Supabase belum diisi di <code>.env.local</code>.</p>
        </div>
      </main>
    );
  }

  const [resolvedParams, supabase] = await Promise.all([searchParams, createClient()]);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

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

  const { data: rawTickets, error: ticketsError } = await query.limit(200);
  if (ticketsError) console.error("[dashboard] tickets error:", ticketsError);

  const allTickets: TicketWithAuthor[] = (rawTickets ?? []).map((row) => ({
    ...row,
    profiles: normalizeAuthor(row.profiles),
  }));

  const initialError = ticketsError
    ? "Gagal memuat daftar tiket. Pastikan tabel dan policy RLS di Supabase sudah aktif."
    : undefined;

  const devErrorDetail =
    ticketsError && process.env.NODE_ENV === "development"
      ? `ticketsError [${ticketsError.code ?? "UNKNOWN"}]: ${ticketsError.message}${profileError?.message ? ` | profileError: ${profileError.message}` : ""}`
      : undefined;

  return (
    <div className="flex flex-1 flex-col">
      <DashboardHeader fullName={fullName} role={role} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 outline-none sm:px-6 sm:py-8"
      >
        <LiveDashboardSection
          initialTickets={allTickets}
          initialError={initialError}
          devErrorDetail={devErrorDetail}
          isAdmin={isAdmin}
          activeStatus={activeStatus}
          activePriority={activePriority}
        />
      </main>
    </div>
  );
}
