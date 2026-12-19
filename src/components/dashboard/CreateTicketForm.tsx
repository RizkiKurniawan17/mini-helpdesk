"use client";

import { AlertCircle, Loader2, Send } from "lucide-react";
import { useActionState, useEffect } from "react";
import {
  createTicket,
  type CreateTicketActionState,
} from "@/app/actions/tickets";
import { TICKET_CATEGORIES } from "@/types/database";

type CreateTicketFormProps = {
  onSuccess: () => void;
  onCancel: () => void;
};

const INITIAL_STATE: CreateTicketActionState = {};

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low — Tidak mendesak" },
  { value: "medium", label: "Medium — Gangguan standar" },
  { value: "high", label: "High — Mendesak / menghambat kerja" },
] as const;

const INPUT_CLASS =
  "min-h-12 w-full rounded-2xl border border-muted/25 bg-canvas/65 px-4 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/85 user-invalid:border-rose-400/75";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="flex items-center gap-1.5 text-xs font-medium text-rose-300">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

export function CreateTicketForm({ onSuccess, onCancel }: CreateTicketFormProps) {
  const [state, formAction, isPending] = useActionState(
    createTicket,
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.success) onSuccess();
  }, [state.success, onSuccess]);

  const errors = state.fieldErrors;

  return (
    <form action={formAction} className="space-y-4">
      <div aria-live="polite" aria-atomic="true" className="empty:hidden">
        {state.error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-rose-950/55 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            <span>{state.error}</span>
          </div>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ticket-title" className="block text-sm font-medium text-foreground">
          Judul Masalah <span className="text-rose-300" aria-hidden="true">*</span>
        </label>
        <input
          id="ticket-title"
          name="title"
          type="text"
          required
          minLength={3}
          maxLength={140}
          autoFocus
          enterKeyHint="next"
          defaultValue={state.values?.title ?? ""}
          aria-invalid={errors?.title ? "true" : "false"}
          aria-describedby={errors?.title ? "ticket-title-error" : undefined}
          placeholder="Contoh: Wi-Fi ruang rapat lantai 2 sering terputus"
          className={INPUT_CLASS}
        />
        <FieldError id="ticket-title-error" message={errors?.title} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="ticket-category" className="block text-sm font-medium text-foreground">
            Kategori <span className="text-rose-300" aria-hidden="true">*</span>
          </label>
          <select
            id="ticket-category"
            name="category"
            required
            defaultValue={state.values?.category ?? "Hardware"}
            aria-invalid={errors?.category ? "true" : "false"}
            aria-describedby={errors?.category ? "ticket-category-error" : undefined}
            className={INPUT_CLASS}
          >
            {TICKET_CATEGORIES.map((category) => (
              <option key={category} value={category} className="bg-canvas text-foreground">
                {category}
              </option>
            ))}
          </select>
          <FieldError id="ticket-category-error" message={errors?.category} />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ticket-priority" className="block text-sm font-medium text-foreground">
            Prioritas <span className="text-rose-300" aria-hidden="true">*</span>
          </label>
          <select
            id="ticket-priority"
            name="priority"
            required
            defaultValue={state.values?.priority ?? "medium"}
            aria-invalid={errors?.priority ? "true" : "false"}
            aria-describedby={errors?.priority ? "ticket-priority-error" : undefined}
            className={INPUT_CLASS}
          >
            {PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-canvas text-foreground">
                {option.label}
              </option>
            ))}
          </select>
          <FieldError id="ticket-priority-error" message={errors?.priority} />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ticket-description" className="block text-sm font-medium text-foreground">
          Deskripsi Masalah <span className="text-rose-300" aria-hidden="true">*</span>
        </label>
        <textarea
          id="ticket-description"
          name="description"
          rows={4}
          required
          minLength={5}
          maxLength={4000}
          defaultValue={state.values?.description ?? ""}
          aria-invalid={errors?.description ? "true" : "false"}
          aria-describedby={errors?.description ? "ticket-description-error" : undefined}
          placeholder="Jelaskan kronologi kendala, lokasi/perangkat, atau pesan error yang muncul..."
          className="w-full resize-y rounded-2xl border border-muted/25 bg-canvas/65 px-4 py-3 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/85 user-invalid:border-rose-400/75"
        />
        <FieldError id="ticket-description-error" message={errors?.description} />
      </div>

      <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="liquid-pill inline-flex min-h-11 cursor-pointer items-center justify-center px-5 text-sm font-medium text-muted transition hover:border-muted/55 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-canvas shadow-lg shadow-black/30 transition hover:bg-accent-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isPending ? (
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
