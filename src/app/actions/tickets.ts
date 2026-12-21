"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { notifyTicketStatusUpdated } from "@/lib/telegram";
import { TICKET_STATUSES, type TicketStatus } from "@/types/database";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isTicketStatus(value: string): value is TicketStatus {
  return (TICKET_STATUSES as readonly string[]).includes(value);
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

  let updatedTitle = "";
  let technicianName = "Teknisi";
  let actorId = "";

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
      .select("full_name, role")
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
        error:
          "Akses ditolak. Hanya Teknisi (Admin) yang dapat mengubah status tiket.",
      };
    }

    actorId = user.id;
    technicianName =
      profile.full_name || user.email?.split("@")[0] || "Teknisi";

    const { data: updated, error: updateError } = await supabase
      .from("tickets")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", ticketId)
      .select("id, title")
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

    updatedTitle = updated.title;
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

  after(async () => {
    await notifyTicketStatusUpdated({
      actorId,
      ticketId,
      title: updatedTitle,
      status,
      technicianName,
    });
  });

  return {
    success: `Status tiket diperbarui menjadi ${STATUS_LABELS[status]}.`,
    updatedStatus: status,
  };
}
