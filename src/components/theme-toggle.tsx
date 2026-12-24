"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Theme = "system" | "light" | "dark";
const STORAGE_KEY = "devmetrics-theme";
const MEDIA_QUERY = "(prefers-color-scheme: dark)";

function getTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle(
    "dark",
    theme === "dark" || (theme === "system" && window.matchMedia(MEDIA_QUERY).matches),
  );
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    const media = window.matchMedia(MEDIA_QUERY);
    const refresh = () => {
      const saved = getTheme();
      setTheme(saved);
      applyTheme(saved);
    };
    refresh();
    media.addEventListener("change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      media.removeEventListener("change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  function changeTheme(next: Theme) {
    setTheme(next);
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The theme still works when browser storage is disabled.
    }
  }

  const Icon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;

  return (
    <div className="flex items-center gap-1.5 rounded-md border bg-background px-2 text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      <select
        aria-label="Color theme"
        title="Color theme"
        className="h-8 cursor-pointer rounded bg-background text-sm text-foreground outline-none"
        value={theme}
        onChange={(event) => changeTheme(event.target.value as Theme)}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </div>
  );
}
