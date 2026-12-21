import { revalidatePath } from "next/cache";
import { after, NextResponse, type NextRequest } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { notifyCommentCreated } from "@/lib/telegram";
import type { TicketAuthor, TicketCommentWithAuthor } from "@/types/database";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_COMMENT_LENGTH = 2000;
const MAX_REQUEST_BODY_BYTES = 16_384;
const MAX_COMMENTS_LIMIT = 200;
const MAX_AFTER_PARAM_LENGTH = 64;

const API_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, private",
  "Cross-Origin-Resource-Policy": "same-origin",
  Vary: "Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site",
  "X-Content-Type-Options": "nosniff",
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

/**
 * Validasi Fetch Metadata & Origin sebelum menyentuh autentikasi/database
 * untuk memblokir permintaan lintas-situs (CSRF / XSSI / XS-Leak).
 */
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

type TicketRouteContext = {
  params: Promise<{ id: string }>;
};

async function authorizeTicketAccess(ticketId: string) {
  if (!isSupabaseConfigured()) {
    return {
      ok: false as const,
      response: jsonResponse(
        { error: "Konfigurasi Supabase belum diisi." },
        503,
      ),
    };
  }

  if (!UUID_PATTERN.test(ticketId)) {
    return {
      ok: false as const,
      response: jsonResponse({ error: "ID tiket tidak valid." }, 400),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    if (authError) console.error("[api/comments] auth error:", authError);
    return {
      ok: false as const,
      response: jsonResponse(
        { error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
        401,
      ),
    };
  }

  const { data: ticket, error: ticketError } = await supabase
    .from("tickets")
    .select("id, title")
    .eq("id", ticketId)
    .maybeSingle();

  if (ticketError) {
    console.error("[api/comments] ticket lookup error:", ticketError);
    return {
      ok: false as const,
      response: jsonResponse(
        {
          error:
            process.env.NODE_ENV === "development"
              ? ticketError.message
              : "Gagal memverifikasi akses tiket.",
        },
        500,
      ),
    };
  }

  if (!ticket) {
    return {
      ok: false as const,
      response: jsonResponse(
        {
          error:
            "Tiket tidak ditemukan atau Anda tidak memiliki akses ke tiket ini.",
        },
        404,
      ),
    };
  }

  return { ok: true as const, supabase, user, ticketTitle: ticket.title };
}

export async function GET(
  request: NextRequest,
  context: TicketRouteContext,
): Promise<NextResponse> {
  const originViolation = checkSameOriginRequest(request, false);
  if (originViolation) return originViolation;

  const { id } = await context.params;
  const auth = await authorizeTicketAccess(id);
  if (!auth.ok) return auth.response;

  const afterRaw = request.nextUrl.searchParams.get("after")?.trim() ?? "";
  let afterIso: string | null = null;

  if (afterRaw) {
    if (afterRaw.length > MAX_AFTER_PARAM_LENGTH) {
      return jsonResponse({ error: "Parameter waktu tidak valid." }, 400);
    }
    const parsedTime = Date.parse(afterRaw);
    if (Number.isNaN(parsedTime)) {
      return jsonResponse({ error: "Parameter waktu tidak valid." }, 400);
    }
    afterIso = new Date(parsedTime).toISOString();
  }

  let query = auth.supabase
    .from("ticket_comments")
    .select(
      "id, ticket_id, user_id, message, created_at, profiles(id, full_name, role)",
    )
    .eq("ticket_id", id);

  if (afterIso) {
    query = query.gte("created_at", afterIso);
  }

  const { data: rawComments, error: commentsError } = await query
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(MAX_COMMENTS_LIMIT);

  if (commentsError) {
    console.error("[api/comments] fetch error:", commentsError);
    return jsonResponse(
      {
        error:
          process.env.NODE_ENV === "development"
            ? commentsError.message
            : "Gagal memuat daftar komentar.",
      },
      500,
    );
  }

  const comments: TicketCommentWithAuthor[] = (rawComments ?? []).map(
    (row) => ({
      ...row,
      profiles: normalizeAuthor(row.profiles),
    }),
  );

  return jsonResponse({
    comments,
    serverTime: new Date().toISOString(),
  });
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

export async function POST(
  request: NextRequest,
  context: TicketRouteContext,
): Promise<NextResponse> {
  const originViolation = checkSameOriginRequest(request, true);
  if (originViolation) return originViolation;

  const { id } = await context.params;
  const auth = await authorizeTicketAccess(id);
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

  const rawMessage = (parsedBody as Record<string, unknown>).message;
  if (typeof rawMessage !== "string") {
    return jsonResponse(
      { fieldError: "Komentar wajib berupa teks." },
      400,
    );
  }

  const message = rawMessage.trim();
  if (!message) {
    return jsonResponse(
      { fieldError: "Komentar tidak boleh kosong." },
      400,
    );
  }

  if (message.length > MAX_COMMENT_LENGTH) {
    return jsonResponse(
      { fieldError: `Komentar maksimal ${MAX_COMMENT_LENGTH} karakter.` },
      400,
    );
  }

  const { data: inserted, error: insertError } = await auth.supabase
    .from("ticket_comments")
    .insert({
      ticket_id: id,
      user_id: auth.user.id,
      message,
    })
    .select(
      "id, ticket_id, user_id, message, created_at, profiles(id, full_name, role)",
    )
    .single();

  if (insertError || !inserted) {
    if (insertError) console.error("[api/comments] insert error:", insertError);
    return jsonResponse(
      {
        error:
          process.env.NODE_ENV === "development" && insertError
            ? insertError.message
            : "Gagal mengirim komentar. Silakan coba lagi.",
      },
      500,
    );
  }

  const comment: TicketCommentWithAuthor = {
    ...inserted,
    profiles: normalizeAuthor(inserted.profiles),
  };

  revalidatePath(`/tickets/${id}`);

  const authorName =
    comment.profiles?.full_name ??
    (auth.user.email?.split("@")[0] || "Pengguna");
  const authorRole = comment.profiles?.role === "admin" ? "admin" : "user";

  after(async () => {
    await notifyCommentCreated({
      actorId: auth.user.id,
      ticketId: id,
      ticketTitle: auth.ticketTitle,
      authorName,
      authorRole,
      message,
    });
  });

  return jsonResponse({ comment }, 201);
}
