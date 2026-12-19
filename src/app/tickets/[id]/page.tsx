import type { Metadata } from "next";
import { Suspense } from "react";
import { TicketDetailContent } from "@/components/tickets/TicketDetailContent";

export const metadata: Metadata = {
  title: "Detail Tiket",
  description: "Lihat detail keluhan IT, status pengerjaan, dan diskusi tiket.",
  robots: { index: false, follow: false },
};

function TicketDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat detail tiket"
      className="flex flex-1 flex-col"
    >
      <div className="px-4 pt-4 sm:px-6">
        <div className="liquid-glass mx-auto h-16 w-full max-w-5xl animate-pulse rounded-3xl" />
      </div>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="liquid-pill h-10 w-44 animate-pulse" />
        <div className="liquid-glass h-80 w-full animate-pulse rounded-3xl" />
        <div className="liquid-glass h-32 w-full animate-pulse rounded-3xl" />
      </main>
    </div>
  );
}

type TicketDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default function TicketDetailPage({ params }: TicketDetailPageProps) {
  return (
    <Suspense fallback={<TicketDetailSkeleton />}>
      <TicketDetailContent params={params} />
    </Suspense>
  );
}
