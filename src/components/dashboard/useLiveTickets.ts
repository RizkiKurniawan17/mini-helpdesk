"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TicketWithAuthor } from "@/types/database";

export type LiveTicketStatus =
  | "live"
  | "paused"
  | "offline"
  | "error"
  | "unauthorized";

type FetchInitWithPriority = RequestInit & {
  priority?: "high" | "low" | "auto";
};

type TicketsApiResponse = {
  tickets?: TicketWithAuthor[];
  error?: string;
};

const BASE_POLL_MS = 5_000;
const MAX_POLL_MS = 30_000;
const REQUEST_TIMEOUT_MS = 10_000;

function sortTicketsNewestFirst(
  items: TicketWithAuthor[],
): TicketWithAuthor[] {
  return items.toSorted(
    (a, b) =>
      b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id),
  );
}

function createDeadlineSignal(
  parentSignal: AbortSignal,
  timeoutMs: number,
): { signal: AbortSignal; cleanup: () => void } {
  if (
    typeof AbortSignal !== "undefined" &&
    typeof AbortSignal.timeout === "function" &&
    typeof AbortSignal.any === "function"
  ) {
    return {
      signal: AbortSignal.any([parentSignal, AbortSignal.timeout(timeoutMs)]),
      cleanup: () => {},
    };
  }

  const controller = new AbortController();
  const onParentAbort = () => controller.abort(parentSignal.reason);
  if (parentSignal.aborted) {
    controller.abort(parentSignal.reason);
    return { signal: controller.signal, cleanup: () => {} };
  }
  parentSignal.addEventListener("abort", onParentAbort, { once: true });
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      window.clearTimeout(timerId);
      parentSignal.removeEventListener("abort", onParentAbort);
    },
  };
}

export function useLiveTickets(
  initialTickets: TicketWithAuthor[],
  initialError?: string,
) {
  const [tickets, setTickets] = useState(initialTickets);
  const [liveStatus, setLiveStatus] = useState<LiveTicketStatus>("live");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncError, setSyncError] = useState<string | undefined>(initialError);
  const [animatedIds, setAnimatedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [announcement, setAnnouncement] = useState("");

  const knownIdsRef = useRef<Set<string>>(
    new Set(initialTickets.map((item) => item.id)),
  );
  const delayRef = useRef(BASE_POLL_MS);
  const pollTimerRef = useRef<number | null>(null);
  const announceTimerRef = useRef<number | null>(null);
  const activeControllerRef = useRef<AbortController | null>(null);
  const stoppedRef = useRef(false);

  const clearScheduledPoll = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const announcePolite = useCallback((message: string) => {
    if (announceTimerRef.current !== null) {
      window.clearTimeout(announceTimerRef.current);
    }
    setAnnouncement("");
    announceTimerRef.current = window.setTimeout(() => {
      setAnnouncement(message);
      announceTimerRef.current = null;
    }, 60);
  }, []);

  const applyServerTickets = useCallback(
    (incoming: TicketWithAuthor[]) => {
      const fresh = incoming.filter((item) => !knownIdsRef.current.has(item.id));
      knownIdsRef.current = new Set(incoming.map((item) => item.id));

      setTickets(sortTicketsNewestFirst(incoming));

      if (fresh.length > 0) {
        setAnimatedIds((prev) => {
          const next = new Set(prev);
          for (const item of fresh) next.add(item.id);
          return next;
        });

        announcePolite(
          fresh.length === 1
            ? `1 tiket baru masuk: ${fresh[0].title}.`
            : `${fresh.length} tiket baru masuk.`,
        );
      }

      return fresh.length;
    },
    [announcePolite],
  );

  const pollOnce = useCallback(
    async (manual: boolean) => {
      if (stoppedRef.current) return;
      if (
        !manual &&
        (document.visibilityState !== "visible" || !navigator.onLine)
      ) {
        return;
      }

      activeControllerRef.current?.abort();
      const controller = new AbortController();
      activeControllerRef.current = controller;
      const { signal, cleanup } = createDeadlineSignal(
        controller.signal,
        REQUEST_TIMEOUT_MS,
      );

      if (manual) setIsRefreshing(true);

      try {
        const init: FetchInitWithPriority = {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          headers: { Accept: "application/json" },
          priority: manual ? "high" : "low",
          signal,
        };

        const response = await fetch("/api/tickets", init);
        const data = (await response.json().catch(() => null)) as
          | TicketsApiResponse
          | null;

        if (response.status === 401) {
          stoppedRef.current = true;
          clearScheduledPoll();
          setLiveStatus("unauthorized");
          setSyncError(
            data?.error ?? "Sesi Anda telah berakhir. Silakan masuk kembali.",
          );
          return;
        }

        if (response.status === 403) {
          stoppedRef.current = true;
          clearScheduledPoll();
          setLiveStatus("error");
          setSyncError(
            data?.error ?? "Akses ke daftar tiket tidak diizinkan.",
          );
          return;
        }

        if (!response.ok || !Array.isArray(data?.tickets)) {
          throw new Error(data?.error ?? `HTTP ${response.status}`);
        }

        delayRef.current = BASE_POLL_MS;
        setLiveStatus("live");
        setSyncError(undefined);

        const addedCount = applyServerTickets(data.tickets);
        if (manual && addedCount === 0) {
          announcePolite("Daftar tiket sudah terbaru.");
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        delayRef.current = Math.min(delayRef.current * 2, MAX_POLL_MS);
        setLiveStatus(navigator.onLine ? "error" : "offline");
        if (manual) {
          setSyncError(
            error instanceof DOMException && error.name === "TimeoutError"
              ? "Permintaan melebihi batas waktu. Coba lagi."
              : "Gagal menyinkronkan tiket. Memeriksa ulang otomatis...",
          );
        }
      } finally {
        cleanup();
        if (activeControllerRef.current === controller) {
          activeControllerRef.current = null;
        }
        if (manual) setIsRefreshing(false);
      }
    },
    [announcePolite, applyServerTickets, clearScheduledPoll],
  );

  const scheduleNextPoll = useCallback(() => {
    const queue = () => {
      clearScheduledPoll();
      if (
        stoppedRef.current ||
        document.visibilityState !== "visible" ||
        !navigator.onLine
      ) {
        return;
      }
      pollTimerRef.current = window.setTimeout(async () => {
        await pollOnce(false);
        queue();
      }, delayRef.current);
    };
    queue();
  }, [clearScheduledPoll, pollOnce]);

  useEffect(() => {
    stoppedRef.current = false;
    delayRef.current = BASE_POLL_MS;
    scheduleNextPoll();

    const onVisibility = () => {
      if (stoppedRef.current) return;
      if (document.visibilityState === "visible") {
        setLiveStatus(navigator.onLine ? "live" : "offline");
        void pollOnce(false).then(scheduleNextPoll);
      } else {
        clearScheduledPoll();
        activeControllerRef.current?.abort();
        setLiveStatus("paused");
      }
    };
    const onOnline = () => {
      if (stoppedRef.current) return;
      delayRef.current = BASE_POLL_MS;
      setLiveStatus("live");
      setSyncError(undefined);
      void pollOnce(false).then(scheduleNextPoll);
    };
    const onOffline = () => {
      if (stoppedRef.current) return;
      clearScheduledPoll();
      activeControllerRef.current?.abort();
      setLiveStatus("offline");
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      stoppedRef.current = true;
      clearScheduledPoll();
      if (announceTimerRef.current !== null) {
        window.clearTimeout(announceTimerRef.current);
      }
      activeControllerRef.current?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [clearScheduledPoll, pollOnce, scheduleNextPoll]);

  const addLocalTicket = useCallback(
    (ticket: TicketWithAuthor) => {
      const isNew = !knownIdsRef.current.has(ticket.id);
      knownIdsRef.current.add(ticket.id);

      setTickets((prev) => {
        const byId = new Map<string, TicketWithAuthor>();
        for (const item of prev) byId.set(item.id, item);
        byId.set(ticket.id, ticket);
        return sortTicketsNewestFirst(Array.from(byId.values()));
      });

      if (isNew) {
        setAnimatedIds((prev) => {
          const next = new Set(prev);
          next.add(ticket.id);
          return next;
        });
      }

      setSyncError(undefined);
      announcePolite("Tiket baru berhasil dibuat.");
    },
    [announcePolite],
  );

  const handleUnauthorized = useCallback(() => {
    stoppedRef.current = true;
    clearScheduledPoll();
    activeControllerRef.current?.abort();
    setLiveStatus("unauthorized");
    setSyncError("Sesi Anda telah berakhir. Silakan masuk kembali.");
  }, [clearScheduledPoll]);

  const refreshNow = useCallback(() => {
    if (stoppedRef.current) return;
    void pollOnce(true).then(scheduleNextPoll);
  }, [pollOnce, scheduleNextPoll]);

  return {
    tickets,
    liveStatus,
    isRefreshing,
    syncError,
    animatedIds,
    announcement,
    refreshNow,
    addLocalTicket,
    handleUnauthorized,
  };
}
