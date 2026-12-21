"use client";

import { AlertCircle, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { useActionState, useState } from "react";
import { loginAction, type AuthActionState } from "@/app/actions/auth";

const INITIAL_STATE: AuthActionState = {};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_STATE,
  );
  const [showPassword, setShowPassword] = useState(false);

  const emailError = state.fieldErrors?.email;
  const passwordError = state.fieldErrors?.password;

  return (
    <form action={formAction} className="space-y-5">
      <div aria-live="polite" aria-atomic="true" className="empty:hidden">
        {state.error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-danger-icon"
              aria-hidden="true"
            />
            <span>{state.error}</span>
          </div>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="login-email"
          className="block text-sm font-medium text-foreground"
        >
          Email <span className="text-danger-icon" aria-hidden="true">*</span>
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          required
          defaultValue={state.values?.email ?? ""}
          aria-invalid={emailError ? "true" : "false"}
          aria-describedby={emailError ? "login-email-error" : undefined}
          placeholder="nama@perusahaan.com"
          className="min-h-12 w-full rounded-2xl border border-muted/25 bg-canvas/55 px-4 text-base text-foreground placeholder:text-muted/55 transition focus:border-muted/70 focus:bg-canvas/75 user-invalid:border-danger-border"
        />
        {emailError ? (
          <p
            id="login-email-error"
            className="flex items-center gap-1.5 text-xs font-medium text-danger-text"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{emailError}</span>
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="login-password"
          className="block text-sm font-medium text-foreground"
        >
          Kata Sandi <span className="text-danger-icon" aria-hidden="true">*</span>
        </label>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            enterKeyHint="done"
            required
            aria-invalid={passwordError ? "true" : "false"}
            aria-describedby={
              passwordError ? "login-password-error" : undefined
            }
            placeholder="Masukkan kata sandi"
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
            id="login-password-error"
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
            <span>Memproses...</span>
          </>
        ) : (
          <>
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Masuk</span>
          </>
        )}
      </button>
    </form>
  );
}
