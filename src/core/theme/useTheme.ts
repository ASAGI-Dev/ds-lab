import { useCallback, useEffect, useState } from "react";

export const THEME_OPTIONS = [
  {
    id: "dark",
    label: "Studio Dark",
    tagline: "Crisp low-glare minimal",
    swatches: ["#0c0e13", "#141821", "#60a5fa"],
  },
  {
    id: "light",
    label: "Studio Light",
    tagline: "Clean daylight paper",
    swatches: ["#f6f7f9", "#ffffff", "#2563eb"],
  },
  {
    id: "playful",
    label: "Playful Pop",
    tagline: "Cartoon ink & hard shadows",
    swatches: ["#fdf6e7", "#18181b", "#e11d48"],
  },
  {
    id: "blueprint",
    label: "Blueprint",
    tagline: "Tactical drafting grid",
    swatches: ["#071320", "#0d2036", "#38bdf8"],
  },
] as const;

export type ThemeId = (typeof THEME_OPTIONS)[number]["id"];

const STORAGE_KEY = "ds-lab-theme";

function isThemeId(value: string | null): value is ThemeId {
  return (
    value === "dark" ||
    value === "light" ||
    value === "playful" ||
    value === "blueprint"
  );
}

function readInitialTheme(): ThemeId {
  if (typeof window === "undefined") return "dark";
  const attr = document.documentElement.getAttribute("data-theme");
  if (isThemeId(attr)) return attr;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isThemeId(saved)) return saved;
  } catch {
    // Ignore restricted storage
  }
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeId>(readInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore restricted storage
    }
  }, [theme]);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
  }, []);

  const cycleTheme = useCallback(() => {
    setThemeState((prev) => {
      const idx = THEME_OPTIONS.findIndex((t) => t.id === prev);
      return THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length].id;
    });
  }, []);

  return { theme, setTheme, cycleTheme };
}
