"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";

const STORAGE_KEY = "color-scheme";

type ColorSchemeOverride = "light" | "dark";
type ColorSchemeMetaValue = ColorSchemeOverride | "light dark";

function getColorSchemeMeta(): HTMLMetaElement | null {
  return document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
}

function applyMetaColorScheme(value: ColorSchemeMetaValue): void {
  const meta = getColorSchemeMeta();
  if (meta) {
    meta.setAttribute("content", value);
  }
}

function getSystemScheme(): ColorSchemeOverride {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getRenderedScheme(
  systemScheme: ColorSchemeOverride,
): ColorSchemeOverride {
  const content = getColorSchemeMeta()?.getAttribute("content");
  if (content === "light" || content === "dark") {
    return content;
  }
  return systemScheme;
}

type ThemeToggleProps = {
  className?: string;
};

export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY && event.key !== null) {
        return;
      }
      const next: ColorSchemeMetaValue =
        event.newValue === "light" || event.newValue === "dark"
          ? event.newValue
          : "light dark";
      applyMetaColorScheme(next);
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  function handleToggle() {
    const systemScheme = getSystemScheme();
    const renderedScheme = getRenderedScheme(systemScheme);
    const targetScheme: ColorSchemeOverride =
      renderedScheme === "dark" ? "light" : "dark";

    if (targetScheme !== systemScheme) {
      try {
        localStorage.setItem(STORAGE_KEY, targetScheme);
      } catch {
        // Storage unavailable; still apply the theme to the current session.
      }
      applyMetaColorScheme(targetScheme);
      return;
    }

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage unavailable; still revert to following the system scheme.
    }
    applyMetaColorScheme("light dark");
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      title="Ganti tema terang atau gelap"
      className={`liquid-pill flex min-h-11 min-w-11 cursor-pointer items-center justify-center px-3 text-sm font-medium text-foreground transition hover:border-muted/60 hover:bg-surface/65 active:scale-[0.98] ${className}`.trim()}
    >
      <span className="theme-toggle-to-light items-center justify-center">
        <Sun className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <span className="visually-hidden">Beralih ke tema terang</span>
      </span>
      <span className="theme-toggle-to-dark items-center justify-center">
        <Moon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <span className="visually-hidden">Beralih ke tema gelap</span>
      </span>
    </button>
  );
}
