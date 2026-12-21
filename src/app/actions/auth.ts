"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export type AuthFieldErrors = {
  fullName?: string;
  email?: string;
  password?: string;
};

export type AuthActionState = {
  error?: string;
  success?: string;
  fieldErrors?: AuthFieldErrors;
  values?: {
    fullName?: string;
    email?: string;
  };
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 100;

function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function mapSupabaseAuthError(message: string): string {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "Email atau kata sandi tidak sesuai.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Email Anda belum diverifikasi. Silakan cek kotak masuk email Anda.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many")) {
    return "Terlalu banyak percobaan. Mohon tunggu beberapa saat lalu coba lagi.";
  }
  if (normalized.includes("password")) {
    return "Kata sandi tidak memenuhi syarat keamanan minimum (minimal 6 karakter).";
  }

  if (process.env.NODE_ENV === "development" && message.trim().length > 0) {
    return message;
  }

  return "Terjadi kendala saat memproses permintaan. Silakan coba lagi.";
}

function formatUnexpectedAuthError(error: unknown): string {
  if (process.env.NODE_ENV === "development") {
    if (error instanceof Error && error.message.trim().length > 0) {
      return error.message;
    }
    return String(error);
  }

  return "Terjadi kendala saat memproses permintaan. Silakan coba lagi.";
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const rawEmail = readFormString(formData, "email").trim().toLowerCase();
  const password = readFormString(formData, "password");

  const fieldErrors: AuthFieldErrors = {};

  if (!rawEmail) {
    fieldErrors.email = "Email wajib diisi.";
  } else if (!EMAIL_PATTERN.test(rawEmail)) {
    fieldErrors.email = "Masukkan alamat email yang valid (contoh: nama@perusahaan.com).";
  }

  if (!password || password.trim().length === 0) {
    fieldErrors.password = "Kata sandi wajib diisi.";
  }

  if (fieldErrors.email || fieldErrors.password) {
    return {
      fieldErrors,
      values: { email: rawEmail },
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      error:
        "Konfigurasi Supabase (.env.local) belum diisi. Hubungi administrator.",
      values: { email: rawEmail },
    };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: rawEmail,
      password,
    });

    if (error) {
      console.error("[auth] error:", error);
      return {
        error: mapSupabaseAuthError(error.message),
        values: { email: rawEmail },
      };
    }
  } catch (error) {
    console.error("[auth] error:", error);
    return {
      error: formatUnexpectedAuthError(error),
      values: { email: rawEmail },
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const fullName = readFormString(formData, "fullName").trim();
  const rawEmail = readFormString(formData, "email").trim().toLowerCase();
  const password = readFormString(formData, "password");

  const fieldErrors: AuthFieldErrors = {};

  if (!fullName) {
    fieldErrors.fullName = "Nama lengkap wajib diisi.";
  } else if (fullName.length < MIN_NAME_LENGTH) {
    fieldErrors.fullName = "Nama lengkap minimal 2 karakter.";
  } else if (fullName.length > MAX_NAME_LENGTH) {
    fieldErrors.fullName = "Nama lengkap maksimal 100 karakter.";
  }

  if (!rawEmail) {
    fieldErrors.email = "Email wajib diisi.";
  } else if (!EMAIL_PATTERN.test(rawEmail)) {
    fieldErrors.email = "Masukkan alamat email yang valid (contoh: nama@perusahaan.com).";
  }

  if (!password || password.trim().length === 0) {
    fieldErrors.password = "Kata sandi wajib diisi.";
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    fieldErrors.password = `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`;
  }

  if (fieldErrors.fullName || fieldErrors.email || fieldErrors.password) {
    return {
      fieldErrors,
      values: { fullName, email: rawEmail },
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      error:
        "Konfigurasi Supabase (.env.local) belum diisi. Hubungi administrator.",
      values: { fullName, email: rawEmail },
    };
  }

  let hasSession = false;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: rawEmail,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      const normalized = error.message.toLowerCase();
      if (
        normalized.includes("user already registered") ||
        normalized.includes("already been registered")
      ) {
        return {
          success:
            "Permintaan pendaftaran diterima. Jika email belum terdaftar, silakan cek kotak masuk email Anda untuk verifikasi; jika sudah memiliki akun, silakan masuk.",
        };
      }

      console.error("[auth] error:", error);
      return {
        error: mapSupabaseAuthError(error.message),
        values: { fullName, email: rawEmail },
      };
    }

    // Supabase mengembalikan identities kosong untuk email yang sudah terdaftar
    // saat proteksi enumerasi aktif; kembalikan pesan netral yang sama.
    const isObfuscatedExistingUser =
      Boolean(data.user) &&
      Array.isArray(data.user?.identities) &&
      data.user.identities.length === 0;

    if (isObfuscatedExistingUser) {
      return {
        success:
          "Permintaan pendaftaran diterima. Jika email belum terdaftar, silakan cek kotak masuk email Anda untuk verifikasi; jika sudah memiliki akun, silakan masuk.",
      };
    }

    hasSession = Boolean(data.session);
  } catch (error) {
    console.error("[auth] error:", error);
    return {
      error: formatUnexpectedAuthError(error),
      values: { fullName, email: rawEmail },
    };
  }

  // Jika Supabase memerlukan konfirmasi email, session belum langsung aktif.
  if (!hasSession) {
    return {
      success:
        "Permintaan pendaftaran diterima. Jika email belum terdaftar, silakan cek kotak masuk email Anda untuk verifikasi; jika sudah memiliki akun, silakan masuk.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  revalidatePath("/", "layout");
  redirect("/login");
}
