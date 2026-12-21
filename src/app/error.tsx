"use client";

import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function AppError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("[app] unhandled error:", error);
  }, [error]);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <section
        role="alert"
        aria-labelledby="app-error-title"
        className="liquid-glass flex w-full max-w-md flex-col items-center rounded-3xl p-8 text-center"
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-danger-border bg-danger-bg text-danger-icon">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>

        <h1
          id="app-error-title"
          className="mt-4 text-2xl font-semibold tracking-tight text-foreground"
        >
          Terjadi Kesalahan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Halaman mengalami kendala tak terduga. Silakan coba muat ulang atau
          kembali ke dashboard.
        </p>

        <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-canvas shadow-lg shadow-black/30 transition hover:bg-accent-hover"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>

          <Link
            href="/dashboard"
            className="liquid-pill inline-flex min-h-11 items-center justify-center gap-2 px-5 text-sm font-medium text-foreground transition hover:border-muted/60"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Ke Dashboard</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
