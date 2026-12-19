"use server";

import { revalidatePath } from "next/cache";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  type TicketCategory,
  type TicketPriority,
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
