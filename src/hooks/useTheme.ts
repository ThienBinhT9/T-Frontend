"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  type TTheme,
  applyThemeToDom,
  getClientTheme,
  resolveEffectiveTheme,
  setThemeCookie,
} from "@/utils/theme";

let themeListeners: Array<() => void> = [];

function subscribeTheme(callback: () => void) {
  themeListeners.push(callback);
  return () => {
    themeListeners = themeListeners.filter((l) => l !== callback);
  };
}

function notifyThemeChange() {
  themeListeners.forEach((l) => l());
}

function getThemeSnapshot(): TTheme {
  return getClientTheme();
}

function getThemeServerSnapshot(): TTheme {
  return "system";
}

function subscribeSystemTheme(callback: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  const handler = () => {
    const currentTheme = getClientTheme();
    if (currentTheme === "system") {
      applyThemeToDom("system");
    }
    callback();
  };

  mediaQuery.addEventListener("change", handler);

  return () => mediaQuery.removeEventListener("change", handler);
}

function getSystemThemeSnapshot() {
  if (typeof window === "undefined") return false;

  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getSystemThemeServerSnapshot() {
  return false;
}

export function useTheme() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );

  const isSystemDark = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemThemeSnapshot,
    getSystemThemeServerSnapshot,
  );

  const resolvedTheme = resolveEffectiveTheme(theme, isSystemDark);

  const setTheme = useCallback((newTheme: TTheme) => {
    setThemeCookie(newTheme);
    applyThemeToDom(newTheme);
    notifyThemeChange();
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme: TTheme = resolvedTheme === "dark" ? "light" : "dark";

    setTheme(nextTheme);
  }, [resolvedTheme, setTheme]);

  return { theme, resolvedTheme, setTheme, toggleTheme };
}
