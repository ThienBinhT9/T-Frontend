"use client";

import React, { useCallback, useRef } from "react";
import { Link, useRouter } from "@/utils/navigation";
import { TAppHref } from "@/types/routes";

export interface AppLinkProps extends Omit<React.ComponentProps<typeof Link>, "href" | "prefetch"> {
  href: TAppHref;
  prefetch?: "intent" | "viewport" | "none";
}

export function AppLink({
  href,
  prefetch = "intent",
  onFocus,
  onMouseEnter,
  onMouseLeave,
  onTouchStart,
  children,
  ...rest
}: AppLinkProps) {
  const router = useRouter();
  const prefetchTimerRef = useRef<NodeJS.Timeout | null>(null);

  const triggerPrefetch = useCallback(() => {
    if (prefetch === "none") return;

    try {
      router.prefetch(href);
    } catch {
      // Ignored in non-browser or test env
    }
  }, [router, href, prefetch]);

  const handleMouseEnter = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      onMouseEnter?.(e);

      if (prefetch === "intent") {
        prefetchTimerRef.current = setTimeout(triggerPrefetch, 120);
      }
    },
    [onMouseEnter, prefetch, triggerPrefetch],
  );

  const handleMouseLeave = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      onMouseLeave?.(e);

      if (prefetchTimerRef.current) {
        clearTimeout(prefetchTimerRef.current);
        prefetchTimerRef.current = null;
      }
    },
    [onMouseLeave],
  );

  const handleFocus = useCallback(
    (e: React.FocusEvent<HTMLAnchorElement>) => {
      onFocus?.(e);

      if (prefetch === "intent") {
        triggerPrefetch();
      }
    },
    [onFocus, prefetch, triggerPrefetch],
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLAnchorElement>) => {
      onTouchStart?.(e);

      if (prefetch === "intent") {
        triggerPrefetch();
      }
    },
    [onTouchStart, prefetch, triggerPrefetch],
  );

  return (
    <Link
      href={href}
      prefetch={prefetch === "viewport"}
      onFocus={handleFocus}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      {...rest}
    >
      {children}
    </Link>
  );
}
