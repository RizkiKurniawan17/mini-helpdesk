"use server";

import { revalidatePath } from "next/cache";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  sendTelegramTestMessage,
  TELEGRAM_BOT_TOKEN_PATTERN,
  TELEGRAM_CHAT_ID_PATTERN,
} from "@/lib/telegram";

export type TelegramSettingsFieldErrors = {
  botToken?: string;
  chatId?: string;
};

export type SaveTelegramSettingsState = {
  error?: string;
  success?: string;
  fieldErrors?: TelegramSettingsFieldErrors;
};

export type TestTelegramNotificationState = {
  error?: string;
  success?: string;
};

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readCheckbox(formData: FormData, key: string): boolean {
  return formData.get(key) === "on";
}

async function requireAdminContext() {
  if (!isSupabaseConfigured()) {
    return {
      ok: false as const,
      error: "Konfigurasi Supabase (.env.local) belum diisi.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    if (authError) console.error("[settings] auth error:", authError);
    return {
      ok: false as const,
      error: "Sesi Anda telah berakhir. Silakan masuk kembali.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[settings] profile check error:", profileError);
    return {
      ok: false as const,
      error:
        process.env.NODE_ENV === "development"
          ? profileError.message
          : "Gagal memverifikasi hak akses akun.",
    };
  }

  if (profile?.role !== "admin") {
    return {
      ok: false as const,
      error: "Akses ditolak. Hanya Admin/Teknisi yang dapat mengelola pengaturan.",
    };
  }

  const fullName =
    profile.full_name || user.email?.split("@")[0] || "Admin";

  return { ok: true as const, supabase, user, fullName };
}

export async function saveTelegramSettings(
  _prevState: SaveTelegramSettingsState,
  formData: FormData,
): Promise<SaveTelegramSettingsState> {
  const admin = await requireAdminContext();
  if (!admin.ok) {
    return { error: admin.error };
  }

  const telegramEnabled = readCheckbox(formData, "telegramEnabled");
  const botToken = readString(formData, "telegramBotToken");
  const chatId = readString(formData, "telegramChatId");
  const notifyOnNewTicket = readCheckbox(formData, "notifyOnNewTicket");
  const notifyOnStatusChange = readCheckbox(formData, "notifyOnStatusChange");
  const notifyOnComment = readCheckbox(formData, "notifyOnComment");

  const fieldErrors: TelegramSettingsFieldErrors = {};

  if (telegramEnabled && !botToken) {
    fieldErrors.botToken =
      "Bot Token wajib diisi saat notifikasi Telegram diaktifkan.";
  } else if (botToken && !TELEGRAM_BOT_TOKEN_PATTERN.test(botToken)) {
    fieldErrors.botToken =
      "Format Bot Token tidak valid (contoh: 123456789:ABCdefGHI...).";
  }

  if (telegramEnabled && !chatId) {
    fieldErrors.chatId =
      "Chat ID wajib diisi saat notifikasi Telegram diaktifkan.";
  } else if (chatId && !TELEGRAM_CHAT_ID_PATTERN.test(chatId)) {
    fieldErrors.chatId =
      "Format Chat ID tidak valid. Gunakan angka (mis. -1001234567890) atau @username.";
  }

  if (fieldErrors.botToken || fieldErrors.chatId) {
    return { fieldErrors };
  }

  try {
    const { error } = await admin.supabase.from("app_settings").upsert(
      {
        id: 1,
        telegram_enabled: telegramEnabled,
        telegram_bot_token: botToken,
        telegram_chat_id: chatId,
        notify_on_new_ticket: notifyOnNewTicket,
        notify_on_status_change: notifyOnStatusChange,
        notify_on_comment: notifyOnComment,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    if (error) {
      console.error("[settings] save error:", error);
      return {
        error:
          process.env.NODE_ENV === "development"
            ? error.message
            : "Gagal menyimpan pengaturan Telegram. Pastikan tabel app_settings sudah dibuat.",
      };
    }
  } catch (error) {
    console.error("[settings] save error:", error);
    return {
      error:
        process.env.NODE_ENV === "development" && error instanceof Error
          ? error.message
          : "Terjadi kendala saat menyimpan pengaturan Telegram.",
    };
  }

  revalidatePath("/settings");

  return {
    success: "Pengaturan notifikasi Telegram berhasil disimpan.",
  };
}

export async function testTelegramNotification(
  _prevState: TestTelegramNotificationState,
  formData: FormData,
): Promise<TestTelegramNotificationState> {
  const admin = await requireAdminContext();
  if (!admin.ok) {
    return { error: admin.error };
  }

  let botToken = readString(formData, "telegramBotToken");
  let chatId = readString(formData, "telegramChatId");

  if (!botToken || !chatId) {
    const { data: saved, error: loadError } = await admin.supabase
      .from("app_settings")
      .select("telegram_bot_token, telegram_chat_id")
      .eq("id", 1)
      .maybeSingle();

    if (loadError) {
      console.error("[settings] load for test error:", loadError);
    }

    if (!botToken && saved?.telegram_bot_token) {
      botToken = saved.telegram_bot_token.trim();
    }
    if (!chatId && saved?.telegram_chat_id) {
      chatId = saved.telegram_chat_id.trim();
    }
  }

  if (!botToken || !chatId) {
    return {
      error:
        "Isi Bot Token dan Chat ID terlebih dahulu (atau simpan pengaturan) sebelum mengirim pesan tes.",
    };
  }

  const result = await sendTelegramTestMessage({
    botToken,
    chatId,
    testedBy: admin.fullName,
  });

  if (!result.ok) {
    return { error: result.error };
  }

  return {
    success: "Pesan tes berhasil dikirim! Silakan cek chat Telegram tujuan.",
  };
}
