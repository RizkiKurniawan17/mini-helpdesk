"use client";

import { AlertCircle, Loader2, Send } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import {
  TICKET_CATEGORIES,
  type TicketCategory,
  type TicketPriority,
  type TicketWithAuthor,
} from "@/types/database";

type CreateTicketFormProps = {
  onSuccess: () => void;
  onCancel: () => void;
  onTicketCreated: (ticket: TicketWithAuthor) => void;
  onUnauthorized: () => void;
};

type FieldErrors = {
  title?: string;
  category?: string;
  priority?: string;
  description?: string;
};

type PostTicketResponse = {
  ticket?: TicketWithAuthor;
  error?: string;
  fieldErrors?: FieldErrors;
};

type FetchInitWithPriority = RequestInit & {
  priority?: "high" | "low" | "auto";
};

const MIN_TITLE_LENGTH = 3;
const MAX_TITLE_LENGTH = 140;
const MIN_DESCRIPTION_LENGTH = 5;
const MAX_DESCRIPTION_LENGTH = 4000;
const SUBMIT_TIMEOUT_MS = 15_000;

const PRIORITY_OPTIONS: readonly { value: TicketPriority; label: string }[] = [
  { value: "low", label: "Low — Tidak mendesak" },
  { value: "medium", label: "Medium — Gangguan standar" },
  { value: "high", label: "High — Mendesak / menghambat kerja" },
];

const INPUT_CLASS =
  "min-h-12 w-full rounded-2xl border border-muted/25 bg-canvas/65 px-4 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/85 aria-[invalid=true]:border-danger-border";

function validateTitle(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return "Judul keluhan wajib diisi.";
  if (trimmed.length < MIN_TITLE_LENGTH) {
    return `Judul minimal ${MIN_TITLE_LENGTH} karakter.`;
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return `Judul maksimal ${MAX_TITLE_LENGTH} karakter.`;
  }
  return undefined;
}

function validateDescription(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return "Deskripsi masalah wajib diisi.";
  if (trimmed.length < MIN_DESCRIPTION_LENGTH) {
    return `Deskripsi minimal ${MIN_DESCRIPTION_LENGTH} karakter.`;
  }
  if (trimmed.length > MAX_DESCRIPTION_LENGTH) {
    return `Deskripsi maksimal ${MAX_DESCRIPTION_LENGTH} karakter.`;
  }
  return undefined;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      className="flex items-center gap-1.5 text-xs font-medium text-danger-text"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

export function CreateTicketForm({
  onSuccess,
  onCancel,
  onTicketCreated,
  onUnauthorized,
}: CreateTicketFormProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<TicketCategory>("Hardware");
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors: FieldErrors = {
      title: validateTitle(title),
      description: validateDescription(description),
    };

    if (nextErrors.title || nextErrors.description) {
      setFieldErrors(nextErrors);
      if (nextErrors.title) titleRef.current?.focus();
      else descriptionRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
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
        body: JSON.stringify({
          title: title.trim(),
          category,
          priority,
          description: description.trim(),
        }),
        priority: "high",
        signal,
      };

      const response = await fetch("/api/tickets", init);
      const data = (await response.json().catch(() => null)) as
        | PostTicketResponse
        | null;

      if (response.status === 401) {
        onUnauthorized();
        setSubmitError(
          data?.error ?? "Sesi Anda telah berakhir. Silakan masuk kembali.",
        );
        return;
      }

      if (!response.ok || !data?.ticket) {
        if (data?.fieldErrors) {
          setFieldErrors(data.fieldErrors);
          if (data.fieldErrors.title) titleRef.current?.focus();
          else if (data.fieldErrors.description) descriptionRef.current?.focus();
        } else {
          setSubmitError(
            data?.error ?? "Gagal membuat tiket baru. Silakan coba lagi.",
          );
        }
        return;
      }

      onTicketCreated(data.ticket);
      onSuccess();
    } catch (error) {
      setSubmitError(
        error instanceof DOMException && error.name === "TimeoutError"
          ? "Pengiriman tiket melebihi batas waktu. Silakan coba lagi."
          : "Gagal terhubung ke server. Periksa koneksi Anda lalu coba lagi.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form method="POST" noValidate onSubmit={handleSubmit} className="space-y-4">
      <div aria-live="polite" aria-atomic="true" className="empty:hidden">
        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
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
        <label
          htmlFor="ticket-title"
          className="block text-sm font-medium text-foreground"
        >
          Judul Masalah{" "}
          <span className="text-danger-icon" aria-hidden="true">*</span>
        </label>
        <input
          ref={titleRef}
          id="ticket-title"
          name="title"
          type="text"
          required
          minLength={MIN_TITLE_LENGTH}
          maxLength={MAX_TITLE_LENGTH}
          autoFocus
          enterKeyHint="next"
          value={title}
          onChange={(e) => {
            const val = e.target.value;
            setTitle(val);
            if (fieldErrors.title && !validateTitle(val)) {
              setFieldErrors((prev) => ({ ...prev, title: undefined }));
            }
          }}
          onBlur={() => {
            if (title.length > 0) {
              setFieldErrors((prev) => ({ ...prev, title: validateTitle(title) }));
            }
          }}
          aria-invalid={fieldErrors.title ? "true" : "false"}
          aria-describedby={fieldErrors.title ? "ticket-title-error" : undefined}
          placeholder="Contoh: Wi-Fi ruang rapat lantai 2 sering terputus"
          className={INPUT_CLASS}
        />
        <FieldError id="ticket-title-error" message={fieldErrors.title} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="ticket-category"
            className="block text-sm font-medium text-foreground"
          >
            Kategori <span className="text-danger-icon" aria-hidden="true">*</span>
          </label>
          <select
            id="ticket-category"
            name="category"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value as TicketCategory)}
            aria-invalid={fieldErrors.category ? "true" : "false"}
            aria-describedby={
              fieldErrors.category ? "ticket-category-error" : undefined
            }
            className={INPUT_CLASS}
          >
            {TICKET_CATEGORIES.map((item) => (
              <option key={item} value={item} className="bg-canvas text-foreground">
                {item}
              </option>
            ))}
          </select>
          <FieldError id="ticket-category-error" message={fieldErrors.category} />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ticket-priority"
            className="block text-sm font-medium text-foreground"
          >
            Prioritas{" "}
            <span className="text-danger-icon" aria-hidden="true">*</span>
          </label>
          <select
            id="ticket-priority"
            name="priority"
            required
            value={priority}
            onChange={(e) => setPriority(e.target.value as TicketPriority)}
            aria-invalid={fieldErrors.priority ? "true" : "false"}
            aria-describedby={
              fieldErrors.priority ? "ticket-priority-error" : undefined
            }
            className={INPUT_CLASS}
          >
            {PRIORITY_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
                className="bg-canvas text-foreground"
              >
                {option.label}
              </option>
            ))}
          </select>
          <FieldError id="ticket-priority-error" message={fieldErrors.priority} />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="ticket-description"
          className="block text-sm font-medium text-foreground"
        >
          Deskripsi Masalah{" "}
          <span className="text-danger-icon" aria-hidden="true">*</span>
        </label>
        <textarea
          ref={descriptionRef}
          id="ticket-description"
          name="description"
          rows={4}
          required
          minLength={MIN_DESCRIPTION_LENGTH}
          maxLength={MAX_DESCRIPTION_LENGTH}
          value={description}
          onChange={(e) => {
            const val = e.target.value;
            setDescription(val);
            if (fieldErrors.description && !validateDescription(val)) {
              setFieldErrors((prev) => ({ ...prev, description: undefined }));
            }
          }}
          onBlur={() => {
            if (description.length > 0) {
              setFieldErrors((prev) => ({
                ...prev,
                description: validateDescription(description),
              }));
            }
          }}
          aria-invalid={fieldErrors.description ? "true" : "false"}
          aria-describedby={
            fieldErrors.description ? "ticket-description-error" : undefined
          }
          placeholder="Jelaskan kronologi kendala, lokasi/perangkat, atau pesan error yang muncul..."
          className="w-full resize-y rounded-2xl border border-muted/25 bg-canvas/65 px-4 py-3 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/85 aria-[invalid=true]:border-danger-border"
        />
        <FieldError
          id="ticket-description-error"
          message={fieldErrors.description}
        />
      </div>

      <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="liquid-pill inline-flex min-h-12 cursor-pointer items-center justify-center px-5 text-sm font-medium text-muted transition hover:border-muted/55 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-canvas shadow-lg shadow-black/30 transition hover:bg-accent-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Mengirim...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Kirim Tiket</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
