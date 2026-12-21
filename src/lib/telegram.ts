import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AppSettings,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "@/types/database";

const TELEGRAM_TIMEOUT_MS = 5_000;
const MAX_COMMENT_SNIPPET_LENGTH = 150;
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_MESSAGES_PER_ACTOR = 5;
const MAX_MESSAGES_GLOBAL = 20;
const MAX_TRACKED_ACTORS = 500;

export const TELEGRAM_BOT_TOKEN_PATTERN = /^\d+:[A-Za-z0-9_-]{20,200}$/;
export const TELEGRAM_CHAT_ID_PATTERN = /^(-?\d{1,32}|@[A-Za-z0-9_]{5,32})$/;

const actorTimestamps = new Map<string, number[]>();
let globalTimestamps: number[] = [];

const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
};

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Teknisi",
  user: "User",
};

function pruneWindow(timestamps: number[], now: number): number[] {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  return timestamps.filter((ts) => ts > cutoff);
}

function allowTelegramSend(actorKey?: string): boolean {
  const now = Date.now();
  globalTimestamps = pruneWindow(globalTimestamps, now);
  if (globalTimestamps.length >= MAX_MESSAGES_GLOBAL) {
    return false;
  }

  if (actorKey) {
    const recent = pruneWindow(actorTimestamps.get(actorKey) ?? [], now);
    if (recent.length >= MAX_MESSAGES_PER_ACTOR) {
      actorTimestamps.set(actorKey, recent);
      return false;
    }

    if (
      actorTimestamps.size >= MAX_TRACKED_ACTORS &&
      !actorTimestamps.has(actorKey)
    ) {
      for (const [key, list] of actorTimestamps) {
        const active = pruneWindow(list, now);
        if (active.length === 0) actorTimestamps.delete(key);
        else actorTimestamps.set(key, active);
      }
      if (actorTimestamps.size >= MAX_TRACKED_ACTORS) {
        const oldestKey = actorTimestamps.keys().next().value;
        if (oldestKey !== undefined) actorTimestamps.delete(oldestKey);
      }
    }

    recent.push(now);
    actorTimestamps.set(actorKey, recent);
  }

  globalTimestamps.push(now);
  return true;
}

export function escapeTelegramHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildTicketLink(ticketId: string): string | null {
  const rawBaseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!rawBaseUrl) return null;

  try {
    const parsed = new URL(rawBaseUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return new URL(
      `/tickets/${encodeURIComponent(ticketId)}`,
      parsed,
    ).toString();
  } catch {
    return null;
  }
}

function formatSnippet(message: string, maxLength: number): string {
  const normalized = message.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

async function loadTelegramSettings(): Promise<AppSettings | null> {
  const adminClient = createAdminClient();
  if (!adminClient) {
    console.warn(
      "[telegram] SKIP: SUPABASE_SERVICE_ROLE_KEY atau NEXT_PUBLIC_SUPABASE_URL belum diisi di server (fallback aktif).",
    );
    return null;
  }

  try {
    const { data, error } = await adminClient
      .from("app_settings")
      .select(
        "id, telegram_enabled, telegram_bot_token, telegram_chat_id, notify_on_new_ticket, notify_on_status_change, notify_on_comment, updated_at",
      )
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      console.error(
        `[telegram] ERROR query app_settings [${error.code ?? "UNKNOWN"}]: ${error.message}`,
      );
      return null;
    }

    if (!data) {
      console.warn(
        "[telegram] SKIP: data app_settings (id = 1) belum tersimpan di database.",
      );
      return null;
    }

    return data;
  } catch (error) {
    const reason = error instanceof Error ? error.name : "UnknownError";
    console.error(`[telegram] ERROR memuat pengaturan (${reason})`);
    return null;
  }
}

async function postToTelegramApi(
  botToken: string,
  chatId: string,
  htmlMessage: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const token = botToken.trim();
  const targetChatId = chatId.trim();

  if (
    !TELEGRAM_BOT_TOKEN_PATTERN.test(token) ||
    !TELEGRAM_CHAT_ID_PATTERN.test(targetChatId)
  ) {
    console.warn(
      "[telegram] SKIP: format telegram_bot_token atau telegram_chat_id tidak valid.",
    );
    return { ok: false, error: "Format Bot Token atau Chat ID tidak valid." };
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        redirect: "error",
        body: JSON.stringify({
          chat_id: targetChatId,
          text: htmlMessage,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
      },
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as {
        description?: string;
      } | null;
      const description =
        typeof errorPayload?.description === "string"
          ? errorPayload.description
          : "Tidak ada deskripsi error";
      console.error(
        `[telegram] ERROR sendMessage HTTP ${response.status}: ${description}`,
      );
      if (response.status === 401) {
        return {
          ok: false,
          error: "Bot Token ditolak Telegram (HTTP 401). Periksa kembali token bot Anda.",
        };
      }
      if (response.status === 400) {
        return {
          ok: false,
          error: "Chat ID tidak ditemukan atau bot belum dimulai/dimasukkan ke grup (HTTP 400).",
        };
      }
      if (response.status === 403) {
        return {
          ok: false,
          error: "Bot tidak memiliki izin mengirim pesan ke Chat ID tersebut (HTTP 403).",
        };
      }
      if (response.status === 429) {
        return {
          ok: false,
          error: "Terlalu banyak permintaan ke Telegram API (HTTP 429). Coba lagi sebentar lagi.",
        };
      }
      return {
        ok: false,
        error: `Telegram API mengembalikan status HTTP ${response.status}.`,
      };
    }

    return { ok: true };
  } catch (error) {
    const reason = error instanceof Error ? error.name : "UnknownError";
    console.error(`[telegram] ERROR gagal mengirim notifikasi (${reason})`);
    return {
      ok: false,
      error:
        reason === "TimeoutError"
          ? "Koneksi ke Telegram API melebihi batas waktu."
          : "Gagal terhubung ke Telegram API.",
    };
  }
}

export async function sendTelegramTestMessage(params: {
  botToken: string;
  chatId: string;
  testedBy: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const html = [
    "<b>✅ Tes Notifikasi Mini IT Helpdesk</b>",
    "",
    `Pesan tes berhasil dikirim oleh <b>${escapeTelegramHtml(params.testedBy)}</b>.`,
    "Integrasi Telegram Bot siap digunakan.",
  ].join("\n");

  return postToTelegramApi(params.botToken, params.chatId, html);
}

type TelegramEventFlag =
  | "notify_on_new_ticket"
  | "notify_on_status_change"
  | "notify_on_comment";

async function sendEventNotification(
  eventFlag: TelegramEventFlag,
  htmlMessage: string,
  actorKey?: string,
): Promise<void> {
  try {
    const settings = await loadTelegramSettings();
    if (!settings) return;

    if (!settings.telegram_enabled) {
      console.info(
        `[telegram] SKIP (${eventFlag}): telegram_enabled bernilai false.`,
      );
      return;
    }

    if (!settings[eventFlag]) {
      console.info(
        `[telegram] SKIP (${eventFlag}): flag event bernilai false.`,
      );
      return;
    }

    const botToken = settings.telegram_bot_token.trim();
    const chatId = settings.telegram_chat_id.trim();
    if (!botToken || !chatId) {
      console.warn(
        `[telegram] SKIP (${eventFlag}): telegram_bot_token atau telegram_chat_id kosong.`,
      );
      return;
    }

    if (!allowTelegramSend(actorKey)) {
      console.warn(
        `[telegram] SKIP (${eventFlag}): batas rate limit notifikasi tercapai.`,
      );
      return;
    }

    const result = await postToTelegramApi(botToken, chatId, htmlMessage);
    if (result.ok) {
      console.info(`[telegram] OK (${eventFlag}): notifikasi terkirim.`);
    }
  } catch (error) {
    const reason = error instanceof Error ? error.name : "UnknownError";
    console.error(`[telegram] ERROR tak terduga pada ${eventFlag} (${reason})`);
  }
}

export type TicketCreatedNotification = {
  actorId?: string;
  ticketId: string;
  title: string;
  category: TicketCategory;
  priority: TicketPriority;
  reporterName: string;
};

export async function notifyTicketCreated(
  payload: TicketCreatedNotification,
): Promise<void> {
  const ticketUrl = buildTicketLink(payload.ticketId);
  const lines = [
    "<b>🎫 Tiket Baru Masuk</b>",
    "",
    `<b>Judul:</b> ${escapeTelegramHtml(payload.title)}`,
    `<b>Kategori:</b> ${escapeTelegramHtml(payload.category)}`,
    `<b>Prioritas:</b> ${escapeTelegramHtml(PRIORITY_LABELS[payload.priority])}`,
    `<b>Pelapor:</b> ${escapeTelegramHtml(payload.reporterName)}`,
  ];

  if (ticketUrl) {
    lines.push(
      "",
      `<a href="${escapeTelegramHtml(ticketUrl)}">Buka Detail Tiket</a>`,
    );
  }

  await sendEventNotification(
    "notify_on_new_ticket",
    lines.join("\n"),
    payload.actorId,
  );
}

export type TicketStatusNotification = {
  actorId?: string;
  ticketId: string;
  title?: string;
  status: TicketStatus;
  technicianName: string;
};

export async function notifyTicketStatusUpdated(
  payload: TicketStatusNotification,
): Promise<void> {
  const ticketUrl = buildTicketLink(payload.ticketId);
  const lines = ["<b>🔄 Status Tiket Diperbarui</b>", ""];

  if (payload.title) {
    lines.push(`<b>Tiket:</b> ${escapeTelegramHtml(payload.title)}`);
  }

  lines.push(
    `<b>Status Baru:</b> ${escapeTelegramHtml(STATUS_LABELS[payload.status])}`,
    `<b>Diubah oleh:</b> ${escapeTelegramHtml(payload.technicianName)} (Teknisi)`,
  );

  if (ticketUrl) {
    lines.push(
      "",
      `<a href="${escapeTelegramHtml(ticketUrl)}">Buka Detail Tiket</a>`,
    );
  }

  await sendEventNotification(
    "notify_on_status_change",
    lines.join("\n"),
    payload.actorId,
  );
}

export type CommentCreatedNotification = {
  actorId?: string;
  ticketId: string;
  ticketTitle?: string;
  authorName: string;
  authorRole: UserRole;
  message: string;
};

export async function notifyCommentCreated(
  payload: CommentCreatedNotification,
): Promise<void> {
  const ticketUrl = buildTicketLink(payload.ticketId);
  const snippet = formatSnippet(payload.message, MAX_COMMENT_SNIPPET_LENGTH);
  const lines = ["<b>💬 Komentar Baru di Tiket</b>", ""];

  if (payload.ticketTitle) {
    lines.push(`<b>Tiket:</b> ${escapeTelegramHtml(payload.ticketTitle)}`);
  }

  lines.push(
    `<b>Pengirim:</b> ${escapeTelegramHtml(payload.authorName)} (${escapeTelegramHtml(ROLE_LABELS[payload.authorRole])})`,
    `<b>Pesan:</b> ${escapeTelegramHtml(snippet)}`,
  );

  if (ticketUrl) {
    lines.push(
      "",
      `<a href="${escapeTelegramHtml(ticketUrl)}">Buka Detail Tiket</a>`,
    );
  }

  await sendEventNotification(
    "notify_on_comment",
    lines.join("\n"),
    payload.actorId,
  );
}
