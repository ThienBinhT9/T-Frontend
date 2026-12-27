"use client";

import { useEffect, useLayoutEffect } from "react";
import { useServerInsertedHTML, usePathname } from "next/navigation";
import { COOKIE_KEYS } from "@/constants/cookies";
import { getClientTheme, applyThemeToDom } from "@/utils/theme";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * ThemeScript Component:
 * 1. Phía Server (SSR): Bơm script chống FOUC vào <head> thông qua useServerInsertedHTML.
 *    Điều này tránh lỗi React 19: "Encountered a script tag while rendering React component".
 * 2. Phía Client: Khi điều hướng chuyển trang hoặc đổi ngôn ngữ (subpath route /vi -> /en),
 *    tự động duy trì và khôi phục class .dark trên thẻ <html> mà không bị reset về Light.
 */
export function ThemeScript() {
  const pathname = usePathname();

  useServerInsertedHTML(() => {
    return (
      <script
        key="theme-prepaint-script"
        dangerouslySetInnerHTML={{
          __html: `
            try {
              const match = document.cookie.match(/(?:^|; )${COOKIE_KEYS.THEME}=([^;]*)/);
              const cookieTheme = match ? decodeURIComponent(match[1]) : 'system';
              const isDark = cookieTheme === 'dark' || (cookieTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
              if (isDark) {
                document.documentElement.classList.add('dark');
                document.documentElement.setAttribute('data-theme', 'dark');
              } else {
                document.documentElement.classList.remove('dark');
                document.documentElement.setAttribute('data-theme', 'light');
              }
            } catch (_) {}
          `,
        }}
      />
    );
  });

  useIsomorphicLayoutEffect(() => {
    const currentTheme = getClientTheme();
    applyThemeToDom(currentTheme);
  }, [pathname]);

  return null;
}
