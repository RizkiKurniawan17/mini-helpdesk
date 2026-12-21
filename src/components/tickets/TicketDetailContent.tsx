import { AlertCircle, ArrowLeft, FileQuestion } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { TicketComments } from "@/components/tickets/TicketComments";
import { TicketDetailCard } from "@/components/tickets/TicketDetailCard";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type {
  TicketAuthor,
  TicketCommentWithAuthor,
  TicketWithAuthor,
  UserRole,
} from "@/types/database";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeAuthor(
  raw: TicketAuthor | TicketAuthor[] | null,
): TicketAuthor | null {
  if (!raw) return null;
  return Array.isArray(raw) ? (raw[0] ?? null) : raw;
}

function TicketUnavailableCard({
  title,
  message,
  devDetail,
}: {
  title: string;
  message: string;
  devDetail?: string;
}) {
  return (
    <section
      aria-label={title}
      className="liquid-glass mx-auto flex w-full max-w-xl flex-col items-center rounded-3xl px-6 py-12 text-center"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-muted/25 bg-surface/45 text-muted">
        <FileQuestion className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
        {title}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{message}</p>
      {devDetail ? (
        <p className="mt-3 rounded-xl border border-danger-border bg-danger-bg px-3 py-2 font-mono text-xs text-danger-text">
          {devDetail}
        </p>
      ) : null}
      <Link
        href="/dashboard"
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-canvas shadow-lg shadow-black/25 transition hover:bg-accent-hover"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Kembali ke Dashboard</span>
      </Link>
    </section>
  );
}

export async function TicketDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  if (!isSupabaseConfigured()) {
    return (
      <main className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-12">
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

  const [{ id }, supabase] = await Promise.all([params, createClient()]);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) console.error("[tickets] profile error:", profileError);

  const role: UserRole = profile?.role === "admin" ? "admin" : "user";
  const isAdmin = role === "admin";
  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const fullName =
    profile?.full_name ?? (metaName || user.email?.split("@")[0] || "Pengguna");

  if (!UUID_PATTERN.test(id)) {
    return (
      <div className="flex flex-1 flex-col">
        <DashboardHeader fullName={fullName} role={role} />
        <main className="mx-auto flex w-full max-w-4xl flex-1 items-center px-4 py-10 sm:px-6">
          <TicketUnavailableCard
            title="Tiket Tidak Ditemukan"
            message="Tautan tiket tidak valid atau tiket sudah tidak tersedia."
          />
        </main>
      </div>
    );
  }

  const [{ data: rawTicket, error: ticketError }, { data: rawComments, error: commentsError }] =
    await Promise.all([
      supabase
        .from("tickets")
        .select(
          "id, user_id, title, description, category, priority, status, created_at, updated_at, profiles(id, full_name, role)",
        )
        .eq("id", id)
        .maybeSingle(),
      supabase
        .from("ticket_comments")
        .select(
          "id, ticket_id, user_id, message, created_at, profiles(id, full_name, role)",
        )
        .eq("ticket_id", id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(500),
    ]);

  if (ticketError) console.error("[tickets] detail error:", ticketError);
  if (commentsError) console.error("[tickets] comments error:", commentsError);

  const ticket: TicketWithAuthor | null = rawTicket
    ? { ...rawTicket, profiles: normalizeAuthor(rawTicket.profiles) }
    : null;

  const comments: TicketCommentWithAuthor[] = (rawComments ?? []).map((row) => ({
    ...row,
    profiles: normalizeAuthor(row.profiles),
  }));

  const commentErrorMessage = commentsError
    ? process.env.NODE_ENV === "development"
      ? `Gagal memuat komentar [${commentsError.code ?? "UNKNOWN"}]: ${commentsError.message}`
      : "Gagal memuat daftar komentar."
    : undefined;

  return (
    <div className="flex flex-1 flex-col">
      <DashboardHeader fullName={fullName} role={role} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 outline-none sm:px-6 sm:py-8"
      >
        {ticketError ? (
          <TicketUnavailableCard
            title="Gagal Memuat Detail Tiket"
            message="Terjadi kendala saat mengambil data tiket dari server."
            devDetail={
              process.env.NODE_ENV === "development"
                ? `[${ticketError.code ?? "UNKNOWN"}]: ${ticketError.message}`
                : undefined
            }
          />
        ) : !ticket ? (
          <TicketUnavailableCard
            title="Tiket Tidak Ditemukan"
            message="Tiket ini tidak ada atau Anda tidak memiliki hak akses untuk membukanya."
          />
        ) : (
          <>
            <TicketDetailCard ticket={ticket} isAdmin={isAdmin} />
            <TicketComments
              key={ticket.id}
              ticketId={ticket.id}
              currentUserId={user.id}
              initialComments={comments}
              initialCommentsError={commentErrorMessage}
            />
          </>
        )}
      </main>
    </div>
  );
}
