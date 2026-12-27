import { appConfig } from "@/config/app";
import { AppApiError } from "../response";
import { IHttpAdapter, IHttpRequestOptions } from "../types";
import { NETWORK_HEADERS } from "../constants";
import { ROUTER_REDIRECTS } from "@/config/routes";
import { redirect } from "@/utils/navigation";
import { getLocale } from "next-intl/server";
import { headers as getNextHeaders } from "next/headers";
import { clearTokens, getTokens } from "../refresh";
import { QUERY_PARAMS_KEYS } from "@/constants/query-params";
import { getServerCookie } from "@/utils/cookies";
import { COOKIE_KEYS } from "@/constants/cookies";

export async function handleSessionExpired(): Promise<void> {
  const locale = await getLocale().catch(() => appConfig.defaultLocale);

  redirect({
    href: {
      pathname: ROUTER_REDIRECTS.unauthenticated,
      query: {
        [QUERY_PARAMS_KEYS.SESSION_EXPIRED]: "true",
      },
    },
    locale,
  });
}

export const serverAdapter: IHttpAdapter = {
  get baseUrl() {
    return appConfig.serverApiUrl;
  },

  async buildHeaders(headers: Headers, customHeaders: HeadersInit): Promise<void> {
    if (!headers.has(NETWORK_HEADERS.ACCEPT_LANGUAGE)) {
      const locale = await getLocale().catch(() => appConfig.defaultLocale);
      headers.set(NETWORK_HEADERS.ACCEPT_LANGUAGE, locale);
    }

    try {
      const incomingHeaders = await getNextHeaders();

      if (!headers.has(NETWORK_HEADERS.USER_AGENT)) {
        const userAgent = incomingHeaders.get(NETWORK_HEADERS.USER_AGENT);
        if (userAgent) {
          headers.set(NETWORK_HEADERS.USER_AGENT, userAgent);
        }
      }

      if (!headers.has(NETWORK_HEADERS.FORWARDED_FOR)) {
        const forwardedFor = incomingHeaders.get(NETWORK_HEADERS.FORWARDED_FOR);
        if (forwardedFor) {
          headers.set(NETWORK_HEADERS.FORWARDED_FOR, forwardedFor);
        }
      }

      if (!headers.has(NETWORK_HEADERS.AUTHORIZATION)) {
        const { accessToken } = await getTokens();
        if (accessToken) {
          headers.set(NETWORK_HEADERS.AUTHORIZATION, `Bearer ${accessToken}`);
        } else if (!headers.has(NETWORK_HEADERS.GUEST_ID)) {
          const guestId = await getServerCookie(COOKIE_KEYS.GUEST_ID);
          if (guestId) {
            headers.set(NETWORK_HEADERS.GUEST_ID, guestId);
          }
        }
      }
    } catch {
      // Ignore when called outside a Next.js request scope
    }

    if (customHeaders) {
      new Headers(customHeaders).forEach((value, key) => {
        headers.set(key, value);
      });
    }
  },

  async onUnauthorized(error: AppApiError, options: IHttpRequestOptions): Promise<never> {
    if (options.skipAuthRefresh) {
      throw error;
    }

    try {
      await clearTokens();
    } catch {
      // RSC cannot mutate cookies directly; proxy/route handler will clear on next request
    }

    await handleSessionExpired();

    throw error;
  },
};
