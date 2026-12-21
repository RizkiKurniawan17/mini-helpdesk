import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsContent } from "@/components/settings/SettingsContent";

export const metadata: Metadata = {
  title: "Pengaturan",
  description: "Kelola konfigurasi notifikasi Telegram Bot untuk Mini IT Helpdesk.",
  robots: { index: false, follow: false },
};

function SettingsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat halaman pengaturan"
      className="flex flex-1 flex-col"
    >
      <div className="px-4 pt-4 sm:px-6">
        <div className="liquid-glass mx-auto h-16 w-full max-w-5xl animate-pulse rounded-3xl" />
      </div>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="liquid-pill h-10 w-44 animate-pulse" />
        <div className="liquid-glass h-96 w-full animate-pulse rounded-3xl" />
      </main>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
