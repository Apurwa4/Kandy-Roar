"use client";

import { useSyncExternalStore } from "react";
import { getServerTheme, getTheme, setTheme, subscribeTheme } from "@/lib/site-theme";

export function useSiteTheme() {
  return { theme: useSyncExternalStore(subscribeTheme, getTheme, getServerTheme), setTheme };
}
