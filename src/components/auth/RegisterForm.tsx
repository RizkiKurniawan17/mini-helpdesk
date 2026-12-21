"use client";

import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
} from "lucide-react";
import { useActionState, useState } from "react";
import { registerAction, type AuthActionState } from "@/app/actions/auth";

const INITIAL_STATE: AuthActionState = {};

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState(
    registerAction,
    INITIAL_STATE,
  );
  const [showPassword, setShowPassword] = useState(false);

  const fullNameError = state.fieldErrors?.fullName;
  const emailError = state.fieldErrors?.email;
  const passwordError = state.fieldErrors?.password;

  return (
    <form action={formAction} className="space-y-5">
      <div aria-live="polite" aria-atomic="true" className="empty:hidden space-y-3">
        {state.error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-icon" aria-hidden="true" />
            <span>{state.error}</span>
          </div>
        ) : null}

        {state.success ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-success-border bg-success-bg px-4 py-3 text-sm text-success-text"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-icon" aria-hidden="true" />
            <span>{state.success}</span>
          </div>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-full-name"
          className="block text-sm font-medium text-foreground"
        >
          Nama Lengkap{" "}
          <span className="text-danger-icon" aria-hidden="true">*</span>
        </label>
        <input
          id="register-full-name"
          name="fullName"
          type="text"
          autoComplete="name"
          enterKeyHint="next"
          required
          minLength={2}
          maxLength={100}
          defaultValue={state.values?.fullName ?? ""}
          aria-invalid={fullNameError ? "true" : "false"}
          aria-describedby={
            fullNameError ? "register-full-name-error" : undefined
          }
          placeholder="Contoh: Budi Santoso"
          className="min-h-12 w-full rounded-2xl border border-muted/25 bg-canvas/55 px-4 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/75 user-invalid:border-danger-border"
        />
        {fullNameError ? (
          <p
            id="register-full-name-error"
            className="flex items-center gap-1.5 text-xs font-medium text-danger-text"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{fullNameError}</span>
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-email"
          className="block text-sm font-medium text-foreground"
        >
          Email <span className="text-danger-icon" aria-hidden="true">*</span>
        </label>
        <input
          id="register-email"
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          required
          defaultValue={state.values?.email ?? ""}
          aria-invalid={emailError ? "true" : "false"}
          aria-describedby={emailError ? "register-email-error" : undefined}
          placeholder="nama@perusahaan.com"
          className="min-h-12 w-full rounded-2xl border border-muted/25 bg-canvas/55 px-4 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/75 user-invalid:border-danger-border"
        />
        {emailError ? (
          <p
            id="register-email-error"
            className="flex items-center gap-1.5 text-xs font-medium text-danger-text"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{emailError}</span>
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-password"
          className="block text-sm font-medium text-foreground"
        >
          Kata Sandi <span className="text-danger-icon" aria-hidden="true">*</span>
        </label>
        <p id="register-password-hint" className="text-xs text-muted/85">
          Minimal 6 karakter.
        </p>
        <div className="relative">
          <input
            id="register-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            enterKeyHint="done"
            required
            minLength={6}
            aria-invalid={passwordError ? "true" : "false"}
            aria-describedby={
              passwordError
                ? "register-password-hint register-password-error"
                : "register-password-hint"
            }
            placeholder="Buat kata sandi"
            className="min-h-12 w-full rounded-2xl border border-muted/25 bg-canvas/55 py-2.5 pr-12 pl-4 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/75 user-invalid:border-danger-border"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-pressed={showPassword}
            aria-label={
              showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
            }
            className="absolute top-1/2 right-1.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-muted transition hover:bg-surface/65 hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {passwordError ? (
          <p
            id="register-password-error"
            className="flex items-center gap-1.5 text-xs font-medium text-danger-text"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{passwordError}</span>
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-base font-semibold text-canvas shadow-lg shadow-black/30 transition hover:bg-accent-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Mendaftarkan...</span>
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Buat Akun</span>
          </>
        )}
      </button>
    </form>
  );
}
