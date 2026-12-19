import { ArrowLeft, FileQuestion } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <section
        aria-labelledby="not-found-title"
        className="liquid-glass flex w-full max-w-md flex-col items-center rounded-3xl p-8 text-center"
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-muted/25 bg-surface/45 text-muted">
          <FileQuestion className="h-6 w-6" aria-hidden="true" />
        </span>

        <p className="mt-4 text-xs font-semibold tracking-widest text-accent uppercase">
          404 — Tidak Ditemukan
        </p>
        <h1
          id="not-found-title"
          className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground"
        >
          Halaman Tidak Tersedia
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Halaman atau tiket yang Anda cari tidak ditemukan atau sudah dipindahkan.
        </p>

        <Link
          href="/dashboard"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-canvas shadow-lg shadow-black/30 transition hover:bg-accent-hover"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Kembali ke Dashboard</span>
        </Link>
      </section>
    </main>
  );
}
