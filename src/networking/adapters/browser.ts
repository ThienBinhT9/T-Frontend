import { extractLocaleAndPath } from "@/utils/routes";
import { IHttpAdapter, IHttpRequestOptions, TExpiredAction } from "../types";
import { QUERY_PARAMS_KEYS } from "@/constants/query-params";
import { routeMatcher, ROUTER_REDIRECTS } from "@/config/routes";
import { NETWORK_HEADERS } from "../constants";
import { appConfig } from "@/config/app";
import { AppApiError } from "../response";
import { getPathname } from "@/utils/navigation";
import { TLocale } from "@/config/i18n";
import { getQueryClient } from "@/config/query";
import { resetAllSessionStores } from "@/store/createStore";
import { useSystemStore } from "@/store/system";
import { TRouteAccess } from "@/types/routes";

let isRedirectingToLogin = false;

export function resetSessionExpirationGuard(): void {
  isRedirectingToLogin = false;
}

function resolveExpiredAction(routeAccess?: TRouteAccess, explicitAction?: TExpiredAction) {
  if (explicitAction) return explicitAction;

  if (routeAccess === "guest") return "none";

  if (routeAccess === "public") return "dialog";

  return "redirect";
}

function clearClientState(): void {
  getQueryClient().clear();
  resetAllSessionStores();
}

export function handleSessionExpired(action?: TExpiredAction): void {
  const { locale, path } = extractLocaleAndPath(window.location.pathname);
  const currentRoute = routeMatcher.findMatchingRoute(path);
  const resolvedAction = resolveExpiredAction(currentRoute?.access, action);

  if (resolvedAction === "none") {
    clearClientState();
    return;
  }

  if (resolvedAction === "dialog") {
    // Deferred Clear: giữ nguyên React Query cache & Zustand draft phía sau Modal
    useSystemStore.getState().openAuthDialog();
    return;
  }

  if (isRedirectingToLogin) {
    return;
  }

  isRedirectingToLogin = true;
  clearClientState();

  const loginPathname = getPathname({
    locale: locale as TLocale,
    href: {
      pathname: ROUTER_REDIRECTS.unauthenticated,
      query: {
        [QUERY_PARAMS_KEYS.CALLBACK_URL]: `${path}${window.location.search}`,
        [QUERY_PARAMS_KEYS.SESSION_EXPIRED]: "true",
      },
    },
  });

  window.location.assign(loginPathname);
}

export const browserAdapter: IHttpAdapter = {
  get baseUrl() {
    return appConfig.apiPrefix;
  },

  async buildHeaders(headers: Headers, customHeaders?: HeadersInit): Promise<void> {
    if (!headers.has(NETWORK_HEADERS.ACCEPT_LANGUAGE)) {
      const locale = document.documentElement.lang || appConfig.defaultLocale;

      headers.set(NETWORK_HEADERS.ACCEPT_LANGUAGE, locale);
    }

    if (customHeaders) {
      new Headers(customHeaders).forEach((value, key) => {
        headers.set(key, value);
      });
    }
  },

  async onUnauthorized(error: AppApiError, options: IHttpRequestOptions): Promise<never> {
    if (!options.skipAuthRefresh) {
      handleSessionExpired(options.expiredAction);
    }

    throw error;
  },
};
