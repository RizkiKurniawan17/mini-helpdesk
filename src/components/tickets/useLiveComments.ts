"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TicketCommentWithAuthor } from "@/types/database";

export type LiveCommentStatus =
  | "live"
  | "paused"
  | "offline"
  | "error"
  | "unauthorized";

type FetchInitWithPriority = RequestInit & {
  priority?: "high" | "low" | "auto";
};

type CommentsApiResponse = {
  comments?: TicketCommentWithAuthor[];
  error?: string;
};

const BASE_POLL_MS = 5_000;
const MAX_POLL_MS = 30_000;
const REQUEST_TIMEOUT_MS = 10_000;

function mergeSortedComments(
  existing: TicketCommentWithAuthor[],
  incoming: TicketCommentWithAuthor[],
): TicketCommentWithAuthor[] {
  const byId = new Map<string, TicketCommentWithAuthor>();
  for (const item of existing) byId.set(item.id, item);
  for (const item of incoming) byId.set(item.id, item);

  return Array.from(byId.values()).toSorted(
    (a, b) =>
      a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id),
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

export function useLiveComments(
  ticketId: string,
  initialComments: TicketCommentWithAuthor[],
  initialError?: string,
) {
  const [comments, setComments] = useState(initialComments);
  const [liveStatus, setLiveStatus] = useState<LiveCommentStatus>("live");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncError, setSyncError] = useState<string | undefined>(initialError);
  const [animatedIds, setAnimatedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [announcement, setAnnouncement] = useState("");

  const knownIdsRef = useRef<Set<string>>(
    new Set(initialComments.map((item) => item.id)),
  );
  const latestCreatedAtRef = useRef<string | null>(
    initialComments.at(-1)?.created_at ?? null,
  );
  const delayRef = useRef(BASE_POLL_MS);
  const pollTimerRef = useRef<number | null>(null);
  const announceTimerRef = useRef<number | null>(null);
  const activeControllerRef = useRef<AbortController | null>(null);
  const stoppedRef = useRef(false);

  useEffect(() => {
    latestCreatedAtRef.current = comments.at(-1)?.created_at ?? null;
  }, [comments]);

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

  const ingestIncoming = useCallback(
    (incoming: TicketCommentWithAuthor[], fromLocalSubmit: boolean) => {
      if (incoming.length === 0) return 0;

      const fresh = incoming.filter((item) => !knownIdsRef.current.has(item.id));
      for (const item of incoming) knownIdsRef.current.add(item.id);

      setComments((prev) => mergeSortedComments(prev, incoming));

      if (fresh.length > 0) {
        setAnimatedIds((prev) => {
          const next = new Set(prev);
          for (const item of fresh) next.add(item.id);
          return next;
        });

        if (fromLocalSubmit) {
          announcePolite("Balasan berhasil dikirim.");
        } else {
          const latestAuthor = fresh.at(-1)?.profiles?.full_name ?? "Pengguna";
          announcePolite(
            fresh.length === 1
              ? `1 komentar baru dari ${latestAuthor}.`
              : `${fresh.length} komentar baru masuk.`,
          );
        }
      }

      return fresh.length;
    },
    [announcePolite],
  );

  const pollOnce = useCallback(
    async (manual: boolean) => {
      if (stoppedRef.current) return;
      if (!manual && (document.visibilityState !== "visible" || !navigator.onLine)) {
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
        const params = new URLSearchParams();
        if (!manual && latestCreatedAtRef.current) {
          params.set("after", latestCreatedAtRef.current);
        }
        const query = params.toString();
        const url = `/api/tickets/${encodeURIComponent(ticketId)}/comments${query ? `?${query}` : ""}`;

        const init: FetchInitWithPriority = {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          headers: { Accept: "application/json" },
          priority: manual ? "high" : "low",
          signal,
        };

        const response = await fetch(url, init);
        const data = (await response.json().catch(() => null)) as
          | CommentsApiResponse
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

        if (response.status === 404 || response.status === 403) {
          stoppedRef.current = true;
          clearScheduledPoll();
          setLiveStatus("error");
          setSyncError(
            data?.error ?? "Tiket tidak ditemukan atau akses tidak tersedia.",
          );
          return;
        }

        if (!response.ok || !Array.isArray(data?.comments)) {
          throw new Error(data?.error ?? `HTTP ${response.status}`);
        }

        delayRef.current = BASE_POLL_MS;
        setLiveStatus("live");
        setSyncError(undefined);

        const addedCount = ingestIncoming(data.comments, false);
        if (manual && addedCount === 0) {
          announcePolite("Daftar komentar sudah terbaru.");
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        delayRef.current = Math.min(delayRef.current * 2, MAX_POLL_MS);
        setLiveStatus(navigator.onLine ? "error" : "offline");
        if (manual) {
          setSyncError(
            error instanceof DOMException && error.name === "TimeoutError"
              ? "Permintaan melebihi batas waktu. Coba lagi."
              : "Gagal menyinkronkan komentar. Memeriksa ulang otomatis...",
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
    [announcePolite, clearScheduledPoll, ingestIncoming, ticketId],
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

  const addLocalComment = useCallback(
    (comment: TicketCommentWithAuthor) => {
      setSyncError(undefined);
      ingestIncoming([comment], true);
    },
    [ingestIncoming],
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
    comments,
    liveStatus,
    isRefreshing,
    syncError,
    animatedIds,
    announcement,
    refreshNow,
    addLocalComment,
    handleUnauthorized,
  };
}
