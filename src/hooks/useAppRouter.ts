"use client";

import { useRouter } from "@/utils/navigation";
import { TAppHref } from "@/types/routes";

export function useAppRouter() {
  const router = useRouter();

  const routePush = (href: TAppHref, options?: Parameters<typeof router.push>[1]) => {
    if (typeof window === "undefined") {
      return;
    }

    router.push(href, options);
  };

  const routeReplace = (href: TAppHref, options?: Parameters<typeof router.replace>[1]) => {
    if (typeof window === "undefined") {
      return;
    }

    router.replace(href, options);
  };

  const routePrefetch = (href: TAppHref) => {
    if (typeof window === "undefined") {
      return;
    }

    router.prefetch(href);
  };

  return {
    ...router,
    push: routePush,
    replace: routeReplace,
    prefetch: routePrefetch,
  };
}
