import { Headset } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";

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
    <main className="relative flex flex-1 flex-col items-center justify-start px-4 py-8 sm:justify-center sm:px-6 sm:py-12">
      <div className="fixed top-4 right-4 z-20 sm:top-6 sm:right-6">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md space-y-6">
        <header className="flex flex-col items-center text-center">
          <div className="liquid-pill mb-4 inline-flex items-center gap-2.5 px-4 py-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-canvas shadow-sm shadow-black/30">
              <Headset className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Mini IT Helpdesk
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
            {subtitle}
          </p>
        </header>

        <section
          aria-label={title}
          className="liquid-glass rounded-3xl p-6 sm:p-8"
        >
          {children}
        </section>

        <p className="text-center text-sm text-muted">
          {footerPrompt}{" "}
          <Link
            href={footerLinkHref}
            className="font-semibold text-foreground underline decoration-muted/40 underline-offset-4 transition-colors hover:text-muted hover:decoration-muted"
          >
            {footerLinkLabel}
          </Link>
        </p>
      </div>
    </main>
  );
}
