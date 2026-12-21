import { revalidatePath } from "next/cache";
import { after, NextResponse, type NextRequest } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { notifyTicketCreated } from "@/lib/telegram";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  type TicketAuthor,
  type TicketCategory,
  type TicketPriority,
  type TicketWithAuthor,
} from "@/types/database";

const MIN_TITLE_LENGTH = 3;
const MAX_TITLE_LENGTH = 140;
const MIN_DESCRIPTION_LENGTH = 5;
const MAX_DESCRIPTION_LENGTH = 4000;
const MAX_REQUEST_BODY_BYTES = 16_384;
const MAX_TICKETS_LIMIT = 200;

const API_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, private",
  "Cross-Origin-Resource-Policy": "same-origin",
  Vary: "Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site",
  "X-Content-Type-Options": "nosniff",
};

type CreateTicketFieldErrors = {
  title?: string;
  category?: string;
  priority?: string;
  description?: string;
};

function jsonResponse(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: API_HEADERS });
}

function normalizeAuthor(
  raw: TicketAuthor | TicketAuthor[] | null,
): TicketAuthor | null {
  if (!raw) return null;
  return Array.isArray(raw) ? (raw[0] ?? null) : raw;
}

function isTicketCategory(value: string): value is TicketCategory {
  return (TICKET_CATEGORIES as readonly string[]).includes(value);
}

function isTicketPriority(value: string): value is TicketPriority {
  return (TICKET_PRIORITIES as readonly string[]).includes(value);
}

function checkSameOriginRequest(
  request: NextRequest,
  requireJson: boolean,
): NextResponse | null {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") {
    return jsonResponse({ error: "Permintaan lintas situs ditolak." }, 403);
  }

  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return jsonResponse({ error: "Origin permintaan tidak diizinkan." }, 403);
  }

  if (requireJson) {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("application/json")) {
      return jsonResponse(
        { error: "Format permintaan harus application/json." },
        415,
      );
    }
  }

  return null;
}

async function readBoundedUtf8Body(
  request: NextRequest,
  maxBytes: number,
): Promise<
  | { ok: true; text: string }
  | { ok: false; status: 400 | 413; error: string }
> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: "Ukuran permintaan terlalu besar.",
      };
    }
  }

  if (!request.body) {
    return { ok: true, text: "" };
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let totalBytes = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        return {
          ok: false,
          status: 413,
          error: "Ukuran permintaan terlalu besar.",
        };
      }

      text += decoder.decode(value, { stream: true });
    }

    text += decoder.decode();
    return { ok: true, text };
  } catch (error) {
    await reader.cancel().catch(() => {});
    if (error instanceof TypeError) {
      return {
        ok: false,
        status: 400,
        error: "Encoding teks permintaan tidak valid (harus UTF-8).",
      };
    }
    return {
      ok: false,
      status: 400,
      error: "Gagal membaca isi permintaan.",
    };
  }
}

async function authenticateRequest() {
  if (!isSupabaseConfigured()) {
    return {
      ok: false as const,
      response: jsonResponse(
        { error: "Konfigurasi Supabase belum diisi." },
        503,
      ),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    if (authError) console.error("[api/tickets] auth error:", authError);
    return {
      ok: false as const,
      response: jsonResponse(
        { error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
        401,
      ),
    };
  }

  return { ok: true as const, supabase, user };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const originViolation = checkSameOriginRequest(request, false);
  if (originViolation) return originViolation;

  const auth = await authenticateRequest();
  if (!auth.ok) return auth.response;

  const { data: profile, error: profileError } = await auth.supabase
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[api/tickets] profile error:", profileError);
  }

  const isAdmin = profile?.role === "admin";

  let query = auth.supabase
    .from("tickets")
    .select(
      "id, user_id, title, description, category, priority, status, created_at, updated_at, profiles(id, full_name, role)",
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (!isAdmin) {
    query = query.eq("user_id", auth.user.id);
  }

  const { data: rawTickets, error: ticketsError } =
    await query.limit(MAX_TICKETS_LIMIT);

  if (ticketsError) {
    console.error("[api/tickets] fetch error:", ticketsError);
    return jsonResponse(
      {
        error:
          process.env.NODE_ENV === "development"
            ? ticketsError.message
            : "Gagal memuat daftar tiket.",
      },
      500,
    );
  }

  const tickets: TicketWithAuthor[] = (rawTickets ?? []).map((row) => ({
    ...row,
    profiles: normalizeAuthor(row.profiles),
  }));

  return jsonResponse({
    tickets,
    serverTime: new Date().toISOString(),
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const originViolation = checkSameOriginRequest(request, true);
  if (originViolation) return originViolation;

  const auth = await authenticateRequest();
  if (!auth.ok) return auth.response;

  const bodyResult = await readBoundedUtf8Body(request, MAX_REQUEST_BODY_BYTES);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(bodyResult.text);
  } catch {
    return jsonResponse({ error: "Format JSON tidak valid." }, 400);
  }

  if (
    !parsedBody ||
    typeof parsedBody !== "object" ||
    Array.isArray(parsedBody)
  ) {
    return jsonResponse({ error: "Payload permintaan tidak valid." }, 400);
  }

  const body = parsedBody as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const category =
    typeof body.category === "string" ? body.category.trim() : "";
  const priority =
    typeof body.priority === "string" ? body.priority.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";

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
    return jsonResponse({ fieldErrors }, 400);
  }

  const { data: inserted, error: insertError } = await auth.supabase
    .from("tickets")
    .insert({
      user_id: auth.user.id,
      title,
      category: category as TicketCategory,
      priority: priority as TicketPriority,
      description,
      status: "open",
    })
    .select(
      "id, user_id, title, description, category, priority, status, created_at, updated_at, profiles(id, full_name, role)",
    )
    .single();

  if (insertError || !inserted) {
    if (insertError) console.error("[api/tickets] insert error:", insertError);
    return jsonResponse(
      {
        error:
          process.env.NODE_ENV === "development" && insertError
            ? insertError.message
            : "Gagal membuat tiket baru. Silakan coba lagi.",
      },
      500,
    );
  }

  const ticket: TicketWithAuthor = {
    ...inserted,
    profiles: normalizeAuthor(inserted.profiles),
  };

  revalidatePath("/dashboard");

  const reporterName =
    ticket.profiles?.full_name ??
    (auth.user.email?.split("@")[0] || "Pengguna");

  after(async () => {
    await notifyTicketCreated({
      actorId: auth.user.id,
      ticketId: ticket.id,
      title: ticket.title,
      category: ticket.category,
      priority: ticket.priority,
      reporterName,
    });
  });

  return jsonResponse({ ticket }, 201);
}
