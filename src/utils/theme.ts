import { COOKIE_KEYS, COOKIE_MAX_AGE } from "@/constants/cookies";
import { getClientCookie, setClientCookie } from "@/utils/cookies";

export type TTheme = "light" | "dark" | "system";
export type TResolvedTheme = "light" | "dark";

export function parseTheme(value?: string | null): TTheme {
  if (value === "light" || value === "dark" || value === "system") {
    return value;
  }
  return "system";
}

export function resolveEffectiveTheme(theme: TTheme, isSystemDark: boolean): TResolvedTheme {
  if (theme === "dark") return "dark";
  if (theme === "light") return "light";

  return isSystemDark ? "dark" : "light";
}

export function getClientTheme(): TTheme {
  const cookieValue = getClientCookie(COOKIE_KEYS.THEME);

  return parseTheme(cookieValue);
}

export function getThemeFromCookieString(cookieString: string): TTheme {
  if (!cookieString) return "system";

  const match = cookieString.match(new RegExp(`(?:^|; )${COOKIE_KEYS.THEME}=([^;]*)`));
  if (!match) return "system";

  return parseTheme(decodeURIComponent(match[1]));
}

export function setThemeCookie(theme: TTheme): void {
  setClientCookie(COOKIE_KEYS.THEME, theme, {
    maxAge: COOKIE_MAX_AGE.THEME,
  });
}

export function applyThemeToDom(theme: TTheme): void {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  const isSystemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const effectiveTheme = resolveEffectiveTheme(theme, isSystemDark);

  if (effectiveTheme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }

  root.setAttribute("data-theme", effectiveTheme);
}
