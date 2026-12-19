"use server";

import { revalidatePath } from "next/cache";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/types/database";

export type CreateTicketFieldErrors = {
  title?: string;
  category?: string;
  priority?: string;
  description?: string;
};

export type CreateTicketActionState = {
  error?: string;
  success?: boolean;
  fieldErrors?: CreateTicketFieldErrors;
  values?: {
    title?: string;
    category?: string;
    priority?: string;
    description?: string;
  };
};

const MIN_TITLE_LENGTH = 3;
const MAX_TITLE_LENGTH = 140;
const MIN_DESCRIPTION_LENGTH = 5;
const MAX_DESCRIPTION_LENGTH = 4000;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isTicketCategory(value: string): value is TicketCategory {
  return (TICKET_CATEGORIES as readonly string[]).includes(value);
}

function isTicketPriority(value: string): value is TicketPriority {
  return (TICKET_PRIORITIES as readonly string[]).includes(value);
}

function isTicketStatus(value: string): value is TicketStatus {
  return (TICKET_STATUSES as readonly string[]).includes(value);
}

export async function createTicket(
  _prevState: CreateTicketActionState,
  formData: FormData,
): Promise<CreateTicketActionState> {
  const title = readField(formData, "title");
  const category = readField(formData, "category");
  const priority = readField(formData, "priority");
  const description = readField(formData, "description");

  const values = { title, category, priority, description };
  const fieldErrors: CreateTicketFieldErrors = {};

  if (!title) {
    fieldErrors.title = "Judul keluhan wajib diisi.";
  } else if (title.length < MIN_TITLE_LENGTH) {
    fieldErrors.title = `Judul minimal ${MIN_TITLE_LENGTH} karakter.`;
  } else if (title.length > MAX_TITLE_LENGTH) {
    fieldErrors.title = `Judul maksimal ${MAX_TITLE_LENGTH} karakter.`;
  }

  if (!isTicketCategory(category)) {
    fieldErrors.category =
      "Pilih kategori yang valid (Hardware, Software, Network, atau Account).";
  }

  if (!isTicketPriority(priority)) {
    fieldErrors.priority =
      "Pilih prioritas yang valid (Low, Medium, atau High).";
  }

  if (!description) {
    fieldErrors.description = "Deskripsi masalah wajib diisi.";
  } else if (description.length < MIN_DESCRIPTION_LENGTH) {
    fieldErrors.description = `Deskripsi minimal ${MIN_DESCRIPTION_LENGTH} karakter.`;
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    fieldErrors.description = `Deskripsi maksimal ${MAX_DESCRIPTION_LENGTH} karakter.`;
  }

  if (
    fieldErrors.title ||
    fieldErrors.category ||
    fieldErrors.priority ||
    fieldErrors.description
  ) {
    return { fieldErrors, values };
  }

  if (!isSupabaseConfigured()) {
    return {
      error: "Konfigurasi Supabase (.env.local) belum diisi.",
      values,
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      if (authError) console.error("[tickets] auth error:", authError);
      return {
        error: "Sesi Anda telah berakhir. Silakan masuk kembali.",
        values,
      };
    }

    const { error } = await supabase.from("tickets").insert({
      user_id: user.id,
      title,
      category: category as TicketCategory,
      priority: priority as TicketPriority,
      description,
      status: "open",
    });

    if (error) {
      console.error("[tickets] create error:", error);
      return {
        error:
          process.env.NODE_ENV === "development"
            ? error.message
            : "Gagal membuat tiket baru. Silakan coba lagi.",
        values,
      };
    }
  } catch (error) {
    console.error("[tickets] create error:", error);
    return {
      error:
        process.env.NODE_ENV === "development" && error instanceof Error
          ? error.message
          : "Terjadi kendala saat menyimpan tiket. Silakan coba lagi.",
      values,
    };
  }

  revalidatePath("/dashboard");
  return { success: true };
}

export type UpdateStatusActionState = {
  error?: string;
  success?: string;
  updatedStatus?: TicketStatus;
};

const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
};

export async function updateTicketStatus(
  _prevState: UpdateStatusActionState,
  formData: FormData,
): Promise<UpdateStatusActionState> {
  const ticketId = readField(formData, "ticketId");
  const status = readField(formData, "status");

  if (!ticketId || !UUID_PATTERN.test(ticketId)) {
    return { error: "ID tiket tidak valid." };
  }

  if (!isTicketStatus(status)) {
    return {
      error: "Status tidak valid. Pilih Open, In Progress, atau Resolved.",
    };
  }

  if (!isSupabaseConfigured()) {
    return { error: "Konfigurasi Supabase (.env.local) belum diisi." };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      if (authError) console.error("[tickets] auth error:", authError);
      return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("[tickets] profile check error:", profileError);
      return {
        error:
          process.env.NODE_ENV === "development"
            ? profileError.message
            : "Gagal memverifikasi hak akses akun.",
      };
    }

    if (profile?.role !== "admin") {
      return {
        error: "Akses ditolak. Hanya Teknisi (Admin) yang dapat mengubah status tiket.",
      };
    }

    const { data: updated, error: updateError } = await supabase
      .from("tickets")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", ticketId)
      .select("id")
      .maybeSingle();

    if (updateError) {
      console.error("[tickets] update status error:", updateError);
      return {
        error:
          process.env.NODE_ENV === "development"
            ? updateError.message
            : "Gagal memperbarui status tiket. Silakan coba lagi.",
      };
    }

    if (!updated) {
      return { error: "Tiket tidak ditemukan atau tidak dapat diperbarui." };
    }
  } catch (error) {
    console.error("[tickets] update status error:", error);
    return {
      error:
        process.env.NODE_ENV === "development" && error instanceof Error
          ? error.message
          : "Terjadi kendala saat memperbarui status tiket.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/tickets/${ticketId}`);

  return {
    success: `Status tiket diperbarui menjadi ${STATUS_LABELS[status]}.`,
    updatedStatus: status,
  };
}

export type CreateCommentActionState = {
  error?: string;
  fieldError?: string;
  successCount?: number;
  value?: string;
};

const MAX_COMMENT_LENGTH = 2000;

export async function createComment(
  prevState: CreateCommentActionState,
  formData: FormData,
): Promise<CreateCommentActionState> {
  const ticketId = readField(formData, "ticketId");
  const message = readField(formData, "message");

  if (!ticketId || !UUID_PATTERN.test(ticketId)) {
    return {
      error: "ID tiket tidak valid.",
      value: message,
      successCount: prevState.successCount,
    };
  }

  if (!message) {
    return {
      fieldError: "Komentar tidak boleh kosong.",
      value: message,
      successCount: prevState.successCount,
    };
  }

  if (message.length > MAX_COMMENT_LENGTH) {
    return {
      fieldError: `Komentar maksimal ${MAX_COMMENT_LENGTH} karakter.`,
      value: message,
      successCount: prevState.successCount,
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      error: "Konfigurasi Supabase (.env.local) belum diisi.",
      value: message,
      successCount: prevState.successCount,
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      if (authError) console.error("[tickets] comment auth error:", authError);
      return {
        error: "Sesi Anda telah berakhir. Silakan masuk kembali.",
        value: message,
        successCount: prevState.successCount,
      };
    }

    const { data: accessibleTicket, error: ticketLookupError } = await supabase
      .from("tickets")
      .select("id")
      .eq("id", ticketId)
      .maybeSingle();

    if (ticketLookupError) {
      console.error("[tickets] comment lookup error:", ticketLookupError);
      return {
        error:
          process.env.NODE_ENV === "development"
            ? ticketLookupError.message
            : "Gagal memverifikasi akses tiket. Silakan coba lagi.",
        value: message,
        successCount: prevState.successCount,
      };
    }

    if (!accessibleTicket) {
      return {
        error: "Tiket tidak ditemukan atau Anda tidak berhak berkomentar di tiket ini.",
        value: message,
        successCount: prevState.successCount,
      };
    }

    const { error: insertError } = await supabase
      .from("ticket_comments")
      .insert({
        ticket_id: ticketId,
        user_id: user.id,
        message,
      });

    if (insertError) {
      console.error("[tickets] create comment error:", insertError);
      return {
        error:
          process.env.NODE_ENV === "development"
            ? insertError.message
            : "Gagal mengirim komentar. Pastikan Anda memiliki akses ke tiket ini.",
        value: message,
        successCount: prevState.successCount,
      };
    }
  } catch (error) {
    console.error("[tickets] create comment error:", error);
    return {
      error:
        process.env.NODE_ENV === "development" && error instanceof Error
          ? error.message
          : "Terjadi kendala saat mengirim komentar. Silakan coba lagi.",
      value: message,
      successCount: prevState.successCount,
    };
  }

  revalidatePath(`/tickets/${ticketId}`);

  return {
    successCount: (prevState.successCount ?? 0) + 1,
  };
}
