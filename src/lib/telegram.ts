import type {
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

const actorTimestamps = new Map<string, number[]>();
let globalTimestamps: number[] = [];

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

    if (actorTimestamps.size >= MAX_TRACKED_ACTORS && !actorTimestamps.has(actorKey)) {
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

function escapeTelegramHtml(input: string): string {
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

export async function sendTelegramMessage(
  htmlMessage: string,
  actorKey?: string,
): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!botToken || !chatId) {
    return;
  }

  if (!allowTelegramSend(actorKey)) {
    return;
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        redirect: "error",
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlMessage,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
      },
    );

    if (!response.ok) {
      // Jangan log URL / token bot agar rahasia tidak bocor ke log server.
      console.error(`[telegram] sendMessage gagal dengan HTTP ${response.status}`);
    }
  } catch (error) {
    const reason = error instanceof Error ? error.name : "UnknownError";
    console.error(`[telegram] gagal mengirim notifikasi (${reason})`);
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
    lines.push("", `<a href="${escapeTelegramHtml(ticketUrl)}">Buka Detail Tiket</a>`);
  }

  await sendTelegramMessage(lines.join("\n"), payload.actorId);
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
    lines.push("", `<a href="${escapeTelegramHtml(ticketUrl)}">Buka Detail Tiket</a>`);
  }

  await sendTelegramMessage(lines.join("\n"), payload.actorId);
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
    lines.push("", `<a href="${escapeTelegramHtml(ticketUrl)}">Buka Detail Tiket</a>`);
  }

  await sendTelegramMessage(lines.join("\n"), payload.actorId);
}
