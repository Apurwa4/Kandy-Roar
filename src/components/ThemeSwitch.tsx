"use client";

import { useSiteTheme } from "@/lib/use-site-theme";

export default function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useSiteTheme();
  const christmas = theme === "christmas";
  return (
    <button
      type="button"
      aria-pressed={christmas}
      onClick={() => setTheme(christmas ? "royal" : "christmas")}
      className={`theme-switch ${compact ? "theme-switch-compact" : ""}`}
    >
      <span aria-hidden="true" className="text-lg">{christmas ? "👑" : "🎄"}</span>
      <span>{christmas ? "Back to Royal" : "Switch to Christmas"}</span>
      {!compact && <span aria-hidden="true" className="theme-switch-sparkle">✧</span>}
    </button>
  );
}
