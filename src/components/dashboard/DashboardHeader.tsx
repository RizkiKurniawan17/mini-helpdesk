import { Headset, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { RoleBadge } from "@/components/tickets/TicketBadges";
import type { UserRole } from "@/types/database";

type DashboardHeaderProps = {
  fullName: string;
  role: UserRole;
};

export function DashboardHeader({ fullName, role }: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-20 px-4 pt-4 sm:px-6">
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-4 z-50 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-canvas shadow-lg"
      >
        Lewati ke konten utama
      </a>
      <nav
        aria-label="Utama"
        className="liquid-glass mx-auto flex w-full max-w-5xl items-center justify-between gap-3 rounded-3xl px-4 py-3 sm:px-6"
      >
        <Link
          href="/dashboard"
          className="flex min-w-0 items-center gap-2.5 rounded-2xl transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-canvas shadow-sm shadow-black/30">
            <Headset className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">
              Mini IT Helpdesk
            </p>
            <p className="hidden text-xs text-muted sm:block">
              Pusat Layanan Tiket IT
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="flex min-w-0 flex-col items-end text-right">
            <span className="max-w-32 truncate text-sm font-medium text-foreground sm:max-w-52">
              {fullName}
            </span>
            <div className="mt-0.5">
              <RoleBadge role={role} />
            </div>
          </div>

          <ThemeToggle />

          {role === "admin" ? (
            <Link
              href="/settings"
              aria-label="Pengaturan notifikasi"
              className="liquid-pill flex min-h-11 min-w-11 items-center justify-center gap-2 px-3 text-sm font-medium text-foreground transition hover:border-muted/60 hover:bg-surface/65 sm:px-4"
            >
              <Settings
                className="h-4 w-4 shrink-0 text-muted"
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Pengaturan</span>
            </Link>
          ) : null}

          <form action={logoutAction}>
            <button
              type="submit"
              aria-label="Keluar dari akun"
              className="liquid-pill flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 px-3 text-sm font-medium text-foreground transition hover:border-muted/60 hover:bg-surface/65 active:scale-[0.98] sm:px-4"
            >
              <LogOut className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </form>
        </div>
      </nav>
    </header>
  );
}
