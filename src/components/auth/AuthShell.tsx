import { Headset } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type AuthShellProps = {
  title: string;
  subtitle: string;
  footerPrompt: string;
  footerLinkLabel: string;
  footerLinkHref: "/login" | "/register";
  children: ReactNode;
};

export function AuthShell({
  title,
  subtitle,
  footerPrompt,
  footerLinkLabel,
  footerLinkHref,
  children,
}: AuthShellProps) {
  return (
    <main className="flex flex-1 flex-col items-center justify-start px-4 py-8 sm:justify-center sm:px-6 sm:py-12">
      <div className="w-full max-w-md space-y-6">
        <header className="flex flex-col items-center text-center">
          <div className="liquid-pill mb-4 inline-flex items-center gap-2.5 px-4 py-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white shadow-sm shadow-brand/30">
              <Headset className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-brand">
              Mini IT Helpdesk
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-600">
            {subtitle}
          </p>
        </header>

        <section
          aria-label={title}
          className="liquid-glass rounded-3xl p-6 sm:p-8"
        >
          {children}
        </section>

        <p className="text-center text-sm text-slate-600">
          {footerPrompt}{" "}
          <Link
            href={footerLinkHref}
            className="font-semibold text-brand underline-offset-4 transition-colors hover:text-brand-hover hover:underline"
          >
            {footerLinkLabel}
          </Link>
        </p>
      </div>
    </main>
  );
}
