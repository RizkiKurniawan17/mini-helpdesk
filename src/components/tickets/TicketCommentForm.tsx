"use client";

import { AlertCircle, Loader2, Send } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import {
  createComment,
  type CreateCommentActionState,
} from "@/app/actions/tickets";

type TicketCommentFormProps = {
  ticketId: string;
};

const INITIAL_STATE: CreateCommentActionState = {
  successCount: 0,
};

export function TicketCommentForm({ ticketId }: TicketCommentFormProps) {
  const [state, formAction, isPending] = useActionState(
    createComment,
    INITIAL_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if ((state.successCount ?? 0) > 0) {
      formRef.current?.reset();
    }
  }, [state.successCount]);

  const fieldError = state.fieldError;

  return (
    <form
      ref={formRef}
      action={formAction}
      className="space-y-3 border-t border-muted/15 pt-5"
    >
      <input type="hidden" name="ticketId" value={ticketId} />

      <div aria-live="polite" aria-atomic="true" className="empty:hidden">
        {state.error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-rose-400/35 bg-rose-950/55 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-300"
              aria-hidden="true"
            />
            <span>{state.error}</span>
          </div>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="comment-message"
          className="block text-sm font-medium text-foreground"
        >
          Tulis Balasan
        </label>
        <textarea
          id="comment-message"
          name="message"
          rows={3}
          required
          maxLength={2000}
          defaultValue={state.value ?? ""}
          aria-invalid={fieldError ? "true" : "false"}
          aria-describedby={fieldError ? "comment-message-error" : undefined}
          placeholder="Tulis tanggapan, pembaruan progres, atau pertanyaan lanjutan..."
          className="w-full resize-y rounded-2xl border border-muted/25 bg-canvas/60 px-4 py-3 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/80 user-invalid:border-rose-400/75"
        />
        {fieldError ? (
          <p
            id="comment-message-error"
            className="flex items-center gap-1.5 text-xs font-medium text-rose-300"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{fieldError}</span>
          </p>
        ) : null}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-canvas shadow-lg shadow-black/30 transition hover:bg-accent-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
        >
          {isPending ? (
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
