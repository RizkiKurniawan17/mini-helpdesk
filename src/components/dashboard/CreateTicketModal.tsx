"use client";

import { Plus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CreateTicketForm } from "@/components/dashboard/CreateTicketForm";
import type { TicketWithAuthor } from "@/types/database";

type CreateTicketModalProps = {
  onTicketCreated: (ticket: TicketWithAuthor) => void;
  onUnauthorized: () => void;
};

function isPointerOutsideDialog(
  event: PointerEvent,
  dialog: HTMLDialogElement,
): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

export function CreateTicketModal({
  onTicketCreated,
  onUnauthorized,
}: CreateTicketModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const openModal = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    setFormKey((prev) => prev + 1);
    setIsOpen(true);
    dialog.showModal();
  }, []);

  const closeModal = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      setIsOpen(false);
    };

    dialog.addEventListener("close", handleClose);

    // Fallback light-dismiss klik backdrop untuk browser tanpa dukungan closedby="any" (mis. Safari).
    const supportsClosedBy = "closedBy" in HTMLDialogElement.prototype;
    let pressedOutside = false;

    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isPointerOutsideDialog(event, dialog);
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isPointerOutsideDialog(event, dialog)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    if (!supportsClosedBy) {
      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener("pointerdown", handlePointerDown);
        dialog.removeEventListener("pointerup", handlePointerUp);
      }
    };
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-canvas shadow-lg shadow-black/30 transition hover:bg-accent-hover active:scale-[0.98]"
      >
        <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Buat Tiket Baru</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="create-ticket-title"
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-auto w-[calc(100%-2rem)] max-w-xl bg-transparent p-0 text-foreground"
      >
        <div className="liquid-glass rounded-3xl p-6 sm:p-7">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h1
                id="create-ticket-title"
                className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
              >
                Buat Tiket Baru
              </h1>
              <p className="mt-1 text-sm text-muted">
                Sampaikan kendala IT Anda agar segera ditangani oleh teknisi.
              </p>
            </div>

            <button
              type="button"
              onClick={closeModal}
              aria-label="Tutup modal buat tiket"
              className="liquid-pill flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center text-muted transition hover:border-muted/60 hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {isOpen ? (
            <CreateTicketForm
              key={formKey}
              onSuccess={closeModal}
              onCancel={closeModal}
              onTicketCreated={onTicketCreated}
              onUnauthorized={onUnauthorized}
            />
          ) : null}
        </div>
      </dialog>
    </>
  );
}
