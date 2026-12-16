"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { DashIcon } from "./Icons";

const STORAGE_KEY = "inapku_dashboard_theme";

const ThemeContext = createContext({
  theme: "light",
  toggleTheme: () => {},
});

export function DashboardThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTheme(saved);
      }
    } catch {
      // Abaikan bila localStorage tidak tersedia
    }
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Abaikan
      }
      return next;
    });
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <div className="inapku-dashboard" data-theme={theme}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useDashboardTheme() {
  return useContext(ThemeContext);
}

export function ThemeToggle({ showLabel = false, className = "" }) {
  const { theme, toggleTheme } = useDashboardTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Ubah ke tema terang" : "Ubah ke tema gelap"}
      title={isDark ? "Tema terang" : "Tema gelap"}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer ${className}`}
      style={{
        borderColor: "var(--dash-border-strong)",
        backgroundColor: "var(--dash-surface)",
        color: "var(--dash-ink)",
      }}
    >
      <DashIcon name={isDark ? "sun" : "moon"} size={17} />
      {showLabel ? <span>{isDark ? "Mode Terang" : "Mode Gelap"}</span> : null}
    </button>
  );
}
