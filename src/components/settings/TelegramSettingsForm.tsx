"use client";

import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Save,
  Send,
} from "lucide-react";
import { useActionState, useState } from "react";
import {
  saveTelegramSettings,
  testTelegramNotification,
  type SaveTelegramSettingsState,
  type TestTelegramNotificationState,
} from "@/app/actions/settings";

export type TelegramSettingsValues = {
  telegramEnabled: boolean;
  telegramBotToken: string;
  telegramChatId: string;
  notifyOnNewTicket: boolean;
  notifyOnStatusChange: boolean;
  notifyOnComment: boolean;
};

type TelegramSettingsFormProps = {
  initialSettings: TelegramSettingsValues;
  loadError?: string;
  serviceRoleConfigured: boolean;
};

const INITIAL_SAVE_STATE: SaveTelegramSettingsState = {};
const INITIAL_TEST_STATE: TestTelegramNotificationState = {};

const INPUT_CLASS =
  "min-h-12 w-full rounded-2xl border border-muted/25 bg-canvas/60 px-4 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/80 aria-[invalid=true]:border-danger-border";

export function TelegramSettingsForm({
  initialSettings,
  loadError,
  serviceRoleConfigured,
}: TelegramSettingsFormProps) {
  const [saveState, saveAction, isSaving] = useActionState(
    saveTelegramSettings,
    INITIAL_SAVE_STATE,
  );
  const [testState, testAction, isTesting] = useActionState(
    testTelegramNotification,
    INITIAL_TEST_STATE,
  );

  const [enabled, setEnabled] = useState(initialSettings.telegramEnabled);
  const [botToken, setBotToken] = useState(initialSettings.telegramBotToken);
  const [chatId, setChatId] = useState(initialSettings.telegramChatId);
  const [notifyNewTicket, setNotifyNewTicket] = useState(
    initialSettings.notifyOnNewTicket,
  );
  const [notifyStatusChange, setNotifyStatusChange] = useState(
    initialSettings.notifyOnStatusChange,
  );
  const [notifyComment, setNotifyComment] = useState(
    initialSettings.notifyOnComment,
  );
  const [showToken, setShowToken] = useState(false);

  const isBusy = isSaving || isTesting;
  const botTokenError = saveState.fieldErrors?.botToken;
  const chatIdError = saveState.fieldErrors?.chatId;

  return (
    <section
      aria-labelledby="telegram-settings-heading"
      className="liquid-glass space-y-6 rounded-3xl p-6 sm:p-8"
    >
      <header className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-accent/35 bg-accent/15 text-accent">
          <Bell className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h1
            id="telegram-settings-heading"
            className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            Notifikasi Telegram Bot
          </h1>
          <p className="mt-1 text-sm text-muted">
            Atur pengiriman notifikasi otomatis ke Telegram pribadi atau grup
            teknisi saat ada tiket baru, perubahan status, atau komentar.
          </p>
        </div>
      </header>

      {!serviceRoleConfigured ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-warning-border bg-warning-bg px-4 py-3 text-sm text-warning-text"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-warning-icon"
            aria-hidden="true"
          />
          <p>
            <code>SUPABASE_SERVICE_ROLE_KEY</code> belum diset di environment
            server. Pengaturan tetap bisa disimpan, tetapi notifikasi otomatis
            yang dipicu user biasa baru akan aktif setelah key tersebut diisi.
          </p>
        </div>
      ) : null}

      {loadError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-danger-icon"
            aria-hidden="true"
          />
          <span>{loadError}</span>
        </div>
      ) : null}

      <form action={saveAction} className="space-y-6">
        <div aria-live="polite" aria-atomic="true" className="empty:hidden space-y-2.5">
          {saveState.error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-icon" aria-hidden="true" />
              <span>{saveState.error}</span>
            </div>
          ) : null}

          {saveState.success ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-success-border bg-success-bg px-4 py-3 text-sm text-success-text"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-icon" aria-hidden="true" />
              <span>{saveState.success}</span>
            </div>
          ) : null}

          {testState.error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-icon" aria-hidden="true" />
              <span>{testState.error}</span>
            </div>
          ) : null}

          {testState.success ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-success-border bg-success-bg px-4 py-3 text-sm text-success-text"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-icon" aria-hidden="true" />
              <span>{testState.success}</span>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-muted/20 bg-canvas/45 px-4 py-4">
          <div className="min-w-0">
            <label
              htmlFor="telegram-enabled"
              className="block cursor-pointer text-sm font-semibold text-foreground"
            >
              Aktifkan Notifikasi Telegram
            </label>
            <p className="mt-0.5 text-xs text-muted">
              Nyalakan agar aplikasi mengirim pesan otomatis saat event tiket terjadi.
            </p>
          </div>
          <input
            id="telegram-enabled"
            name="telegramEnabled"
            type="checkbox"
            role="switch"
            aria-checked={enabled}
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full border border-muted/35 bg-surface/60 transition before:block before:h-4 before:w-4 before:translate-x-1 before:translate-y-0.5 before:rounded-full before:bg-foreground before:transition checked:border-accent checked:bg-accent checked:before:translate-x-5 checked:before:bg-canvas"
          />
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="telegram-bot-token"
              className="block text-sm font-medium text-foreground"
            >
              Bot Token
            </label>
            <p id="telegram-bot-token-hint" className="text-xs text-muted/85">
              Didapatkan dari <code>@BotFather</code> di Telegram.
            </p>
            <div className="relative">
              <input
                id="telegram-bot-token"
                name="telegramBotToken"
                type={showToken ? "text" : "password"}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                aria-invalid={botTokenError ? "true" : "false"}
                aria-describedby={
                  botTokenError
                    ? "telegram-bot-token-hint telegram-bot-token-error"
                    : "telegram-bot-token-hint"
                }
                placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                className={`${INPUT_CLASS} pr-12 font-mono text-sm`}
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-pressed={showToken}
                aria-label={
                  showToken ? "Sembunyikan Bot Token" : "Tampilkan Bot Token"
                }
                className="absolute top-1/2 right-1.5 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-muted transition hover:bg-surface/65 hover:text-foreground"
              >
                {showToken ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {botTokenError ? (
              <p
                id="telegram-bot-token-error"
                className="flex items-center gap-1.5 text-xs font-medium text-danger-text"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{botTokenError}</span>
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="telegram-chat-id"
              className="block text-sm font-medium text-foreground"
            >
              Chat ID Tujuan
            </label>
            <p id="telegram-chat-id-hint" className="text-xs text-muted/85">
              Mendukung ID pribadi (mis. <code>123456789</code>) maupun ID grup
              negatif (mis. <code>-1001234567890</code>).
            </p>
            <input
              id="telegram-chat-id"
              name="telegramChatId"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              aria-invalid={chatIdError ? "true" : "false"}
              aria-describedby={
                chatIdError
                  ? "telegram-chat-id-hint telegram-chat-id-error"
                  : "telegram-chat-id-hint"
              }
              placeholder="-1001234567890"
              className={`${INPUT_CLASS} font-mono text-sm`}
            />
            {chatIdError ? (
              <p
                id="telegram-chat-id-error"
                className="flex items-center gap-1.5 text-xs font-medium text-danger-text"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{chatIdError}</span>
              </p>
            ) : null}
          </div>
        </div>

        <fieldset className="space-y-3 rounded-2xl border border-muted/20 bg-canvas/40 p-4">
          <legend className="px-1 text-xs font-semibold tracking-wide text-muted uppercase">
            Jenis Event Notifikasi
          </legend>

          <label className="flex cursor-pointer items-center gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              name="notifyOnNewTicket"
              checked={notifyNewTicket}
              onChange={(e) => setNotifyNewTicket(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-muted/40"
            />
            <span>Tiket baru dibuat oleh pengguna</span>
          </label>

          <label className="flex cursor-pointer items-center gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              name="notifyOnStatusChange"
              checked={notifyStatusChange}
              onChange={(e) => setNotifyStatusChange(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-muted/40"
            />
            <span>Status tiket diperbarui (Open / In Progress / Resolved)</span>
          </label>

          <label className="flex cursor-pointer items-center gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              name="notifyOnComment"
              checked={notifyComment}
              onChange={(e) => setNotifyComment(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-muted/40"
            />
            <span>Komentar baru dikirim pada tiket</span>
          </label>
        </fieldset>

        <div className="flex flex-col-reverse gap-3 border-t border-muted/15 pt-5 sm:flex-row sm:justify-end">
          <button
            type="submit"
            formAction={testAction}
            disabled={isBusy}
            className="liquid-pill inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 px-5 text-sm font-semibold text-foreground transition hover:border-muted/60 hover:bg-surface/65 disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isTesting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Mengirim Tes...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Kirim Pesan Tes</span>
              </>
            )}
          </button>

          <button
            type="submit"
            disabled={isBusy}
            className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-canvas shadow-lg shadow-black/30 transition hover:bg-accent-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Simpan Pengaturan</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
