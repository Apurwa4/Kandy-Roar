export type SiteTheme = "royal" | "christmas";

const STORAGE_KEY = "kandy-roar-theme";
let currentTheme: SiteTheme = "royal";
let initialized = false;
const listeners = new Set<() => void>();

function readPreference(): SiteTheme {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "christmas" ? "christmas" : "royal";
  } catch {
    return "royal";
  }
}

function applyTheme(theme: SiteTheme) {
  currentTheme = theme;
  document.documentElement.dataset.theme = theme;
  listeners.forEach((listener) => listener());
}

function syncPreference(event: StorageEvent) {
  if (event.key === STORAGE_KEY || event.key === null) applyTheme(readPreference());
}

export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  if (!initialized) {
    initialized = true;
    applyTheme(readPreference());
  }
  if (listeners.size === 1) window.addEventListener("storage", syncPreference);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", syncPreference);
  };
}

export const getTheme = () => currentTheme;
// A stable server snapshot keeps the initial render identical during hydration.
export const getServerTheme = (): SiteTheme => "royal";

export function setTheme(theme: SiteTheme) {
  applyTheme(theme);
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // The switch still works for this visit when browser storage is unavailable.
  }
}
