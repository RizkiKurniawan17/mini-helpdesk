"use client";

import { AlertCircle, Loader2, Send } from "lucide-react";
import {
  type FormEvent,
  type KeyboardEvent,
  useRef,
  useState,
} from "react";
import type { TicketCommentWithAuthor } from "@/types/database";

type TicketCommentFormProps = {
  ticketId: string;
  onCommentCreated: (comment: TicketCommentWithAuthor) => void;
  onUnauthorized: () => void;
};

type PostCommentResponse = {
  comment?: TicketCommentWithAuthor;
  error?: string;
  fieldError?: string;
};

type FetchInitWithPriority = RequestInit & {
  priority?: "high" | "low" | "auto";
};

const MAX_COMMENT_LENGTH = 2000;
const SUBMIT_TIMEOUT_MS = 15_000;

function validateMessage(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "Komentar tidak boleh kosong.";
  if (trimmed.length > MAX_COMMENT_LENGTH) {
    return `Komentar maksimal ${MAX_COMMENT_LENGTH} karakter.`;
  }
  return null;
}

export function TicketCommentForm({
  ticketId,
  onCommentCreated,
  onUnauthorized,
}: TicketCommentFormProps) {
  const [message, setMessage] = useState("");
  const [hasEdited, setHasEdited] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleChange = (value: string) => {
    setMessage(value);
    setHasEdited(true);
    setSubmitError(null);
    if (fieldError && !validateMessage(value)) {
      setFieldError(null);
    }
  };

  const handleBlur = () => {
    if (!hasEdited) return;
    setFieldError(validateMessage(message));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      (event.ctrlKey || event.metaKey) &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validationError = validateMessage(message);
    if (validationError) {
      setHasEdited(true);
      setFieldError(validationError);
      textareaRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setFieldError(null);
    setSubmitError(null);

    const signal =
      typeof AbortSignal !== "undefined" &&
      typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(SUBMIT_TIMEOUT_MS)
        : undefined;

    try {
      const init: FetchInitWithPriority = {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ message: message.trim() }),
        priority: "high",
        signal,
      };

      const response = await fetch(
        `/api/tickets/${encodeURIComponent(ticketId)}/comments`,
        init,
      );
      const data = (await response.json().catch(() => null)) as
        | PostCommentResponse
        | null;

      if (response.status === 401) {
        onUnauthorized();
        setSubmitError(
          data?.error ?? "Sesi Anda telah berakhir. Silakan masuk kembali.",
        );
        return;
      }

      if (!response.ok || !data?.comment) {
        if (data?.fieldError) {
          setFieldError(data.fieldError);
          textareaRef.current?.focus();
        } else {
          setSubmitError(
            data?.error ?? "Gagal mengirim komentar. Silakan coba lagi.",
          );
        }
        return;
      }

      onCommentCreated(data.comment);
      setMessage("");
      setHasEdited(false);
      setFieldError(null);
      textareaRef.current?.focus();
    } catch (error) {
      setSubmitError(
        error instanceof DOMException && error.name === "TimeoutError"
          ? "Pengiriman komentar melebihi batas waktu. Silakan coba lagi."
          : "Gagal terhubung ke server. Periksa koneksi Anda lalu coba lagi.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const describedByIds = fieldError
    ? "comment-message-hint comment-message-error"
    : "comment-message-hint";

  return (
    <form
      ref={formRef}
      method="POST"
      noValidate
      aria-label="Form kirim balasan komentar"
      onSubmit={handleSubmit}
      className="space-y-3 border-t border-muted/15 pt-5"
    >
      <div aria-live="polite" aria-atomic="true" className="empty:hidden">
        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-danger-icon"
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </div>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor="comment-message"
            className="block text-sm font-medium text-foreground"
          >
            Tulis Balasan
          </label>
          <span
            aria-hidden="true"
            className="text-xs text-muted/75 tabular-nums"
          >
            {message.length}/{MAX_COMMENT_LENGTH}
          </span>
        </div>

        <p id="comment-message-hint" className="text-xs text-muted/80">
          Tekan Ctrl+Enter (atau Cmd+Enter) untuk mengirim balasan secara cepat.
        </p>

        <textarea
          ref={textareaRef}
          id="comment-message"
          name="message"
          rows={3}
          required
          maxLength={MAX_COMMENT_LENGTH}
          value={message}
          onChange={(event) => handleChange(event.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          aria-invalid={fieldError ? "true" : "false"}
          aria-describedby={describedByIds}
          placeholder="Tulis tanggapan, pembaruan progres, atau pertanyaan lanjutan..."
          className="w-full resize-y rounded-2xl border border-muted/25 bg-canvas/60 px-4 py-3 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/80 aria-[invalid=true]:border-danger-border"
        />

        {fieldError ? (
          <p
            id="comment-message-error"
            className="flex items-center gap-1.5 text-xs font-medium text-danger-text"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{fieldError}</span>
          </p>
        ) : null}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-canvas shadow-lg shadow-black/30 transition hover:bg-accent-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Mengirim...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Kirim Balasan</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
