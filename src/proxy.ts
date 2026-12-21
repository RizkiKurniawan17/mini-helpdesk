import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";

const AUTH_ROUTES = new Set(["/login", "/register"]);

const API_ERROR_HEADERS = {
  "Cache-Control": "no-store, private",
  "Cross-Origin-Resource-Policy": "same-origin",
  Vary: "Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site",
  "X-Content-Type-Options": "nosniff",
};

function jsonErrorWithCookies(
  message: string,
  status: number,
  sourceResponse?: NextResponse,
): NextResponse {
  const response = NextResponse.json(
    { error: message },
    { status, headers: API_ERROR_HEADERS },
  );

  sourceResponse?.cookies.getAll().forEach((cookie) => {
    response.cookies.set(cookie);
  });

  return response;
}

function redirectWithCookies(
  targetUrl: URL,
  sourceResponse: NextResponse,
): NextResponse {
  const redirectResponse = NextResponse.redirect(targetUrl);

  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });

  return redirectResponse;
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const isAuthRoute = AUTH_ROUTES.has(pathname);
  const isRootRoute = pathname === "/";
  const isApiRoute = pathname.startsWith("/api/");

  if (isApiRoute) {
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin") {
      return jsonErrorWithCookies("Permintaan lintas situs ditolak.", 403);
    }

    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin) {
      return jsonErrorWithCookies("Origin permintaan tidak diizinkan.", 403);
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    if (isApiRoute) {
      return jsonErrorWithCookies("Konfigurasi Supabase belum diisi.", 503);
    }
    if (isRootRoute || !isAuthRoute) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        supabaseResponse = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Memanggil getUser() memverifikasi & menyegarkan session token Supabase di server.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isRootRoute) {
    const destination = user ? "/dashboard" : "/login";
    return redirectWithCookies(
      new URL(destination, request.url),
      supabaseResponse,
    );
  }

  if (isAuthRoute) {
    if (user) {
      return redirectWithCookies(
        new URL("/dashboard", request.url),
        supabaseResponse,
      );
    }
    return supabaseResponse;
  }

  if (!user) {
    if (isApiRoute) {
      return jsonErrorWithCookies(
        "Sesi Anda telah berakhir. Silakan masuk kembali.",
        401,
        supabaseResponse,
      );
    }
    return redirectWithCookies(
      new URL("/login", request.url),
      supabaseResponse,
    );
  }

  if (!isApiRoute) {
    supabaseResponse.headers.set("Cache-Control", "no-store, private");
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
