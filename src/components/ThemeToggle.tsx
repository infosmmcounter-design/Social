"use client";

import { useEffect, useState } from "react";
import { useLang } from "./LanguageProvider";

type Theme = "light" | "dark";

function readStoredTheme(): Theme {
  try {
    const saved = localStorage.getItem("sf_theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* ignore */
  }
  return "light";
}

function persistTheme(theme: Theme) {
  try {
    localStorage.setItem("sf_theme", theme);
    document.cookie = `sf_theme=${theme};path=/;max-age=31536000;samesite=lax`;
  } catch {
    /* ignore */
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  persistTheme(theme);
}

export function ThemeToggle() {
  const { t } = useLang();
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const next = readStoredTheme();
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
  }

  const dark = theme === "dark";
  const label = dark ? t("nav.themeLight") : t("nav.themeDark");

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={dark}
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      {dark ? (
        <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="4" fill="currentColor" />
          <path
            d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden>
          <path
            d="M21 14.5A8.5 8.5 0 0 1 9.5 3 7 7 0 1 0 21 14.5z"
            fill="currentColor"
          />
        </svg>
      )}
    </button>
  );
}
