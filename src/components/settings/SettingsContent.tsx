import { AlertCircle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import {
  TelegramSettingsForm,
  type TelegramSettingsValues,
} from "@/components/settings/TelegramSettingsForm";
import { isAdminSupabaseConfigured } from "@/lib/supabase/admin";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const DEFAULT_SETTINGS: TelegramSettingsValues = {
  telegramEnabled: false,
  telegramBotToken: "",
  telegramChatId: "",
  notifyOnNewTicket: true,
  notifyOnStatusChange: true,
  notifyOnComment: true,
};

export async function SettingsContent() {
  await connection();

  if (!isSupabaseConfigured()) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-12">
        <div
          role="alert"
          className="liquid-glass flex max-w-md items-start gap-3 rounded-3xl p-6 text-sm text-danger-text"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-danger-icon"
            aria-hidden="true"
          />
          <p>
            Konfigurasi Supabase belum diisi di <code>.env.local</code>.
          </p>
        </div>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) console.error("[settings] profile error:", profileError);

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const fullName =
    profile.full_name ?? (metaName || user.email?.split("@")[0] || "Admin");

  const { data: rawSettings, error: settingsError } = await supabase
    .from("app_settings")
    .select(
      "telegram_enabled, telegram_bot_token, telegram_chat_id, notify_on_new_ticket, notify_on_status_change, notify_on_comment",
    )
    .eq("id", 1)
    .maybeSingle();

  if (settingsError) console.error("[settings] load error:", settingsError);

  const initialSettings: TelegramSettingsValues = rawSettings
    ? {
        telegramEnabled: rawSettings.telegram_enabled,
        telegramBotToken: rawSettings.telegram_bot_token,
        telegramChatId: rawSettings.telegram_chat_id,
        notifyOnNewTicket: rawSettings.notify_on_new_ticket,
        notifyOnStatusChange: rawSettings.notify_on_status_change,
        notifyOnComment: rawSettings.notify_on_comment,
      }
    : DEFAULT_SETTINGS;

  const loadErrorMessage = settingsError
    ? process.env.NODE_ENV === "development"
      ? `Gagal memuat tabel app_settings [${settingsError.code ?? "UNKNOWN"}]: ${settingsError.message}`
      : "Gagal memuat pengaturan dari database. Pastikan tabel app_settings sudah dibuat di Supabase."
    : undefined;

  return (
    <div className="flex flex-1 flex-col">
      <DashboardHeader fullName={fullName} role="admin" />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 outline-none sm:px-6 sm:py-8"
      >
        <div>
          <Link
            href="/dashboard"
            className="liquid-pill inline-flex min-h-10 items-center gap-2 px-4 text-sm font-medium text-muted transition hover:border-muted/60 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Kembali ke Dashboard</span>
          </Link>
        </div>

        <TelegramSettingsForm
          initialSettings={initialSettings}
          loadError={loadErrorMessage}
          serviceRoleConfigured={isAdminSupabaseConfigured()}
        />
      </main>
    </div>
  );
}
