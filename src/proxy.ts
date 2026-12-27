import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { appConfig } from "@/config/app";
import { routing } from "@/config/i18n";
import { routeMatcher, ROUTER_REDIRECTS } from "@/config/routes";
import { COOKIE_KEYS } from "@/constants/cookies";
import { QUERY_PARAMS_KEYS } from "@/constants/query-params";
import { extractLocaleAndPath } from "@/utils/routes";
import { clearTokens, getTokens, refreshSession, setTokens } from "./networking/refresh";
import { isUnauthorizedError } from "./networking";
import { ensureGuestId, setGuestId } from "./utils/cookies";

const handleI18nRouting = createMiddleware(routing);

function isPrefetchRequest(request: NextRequest): boolean {
  return (
    request.headers.get("purpose") === "prefetch" || request.headers.has("next-router-prefetch")
  );
}

async function syncRequestSession(request: NextRequest) {
  if (request.nextUrl.searchParams.get(QUERY_PARAMS_KEYS.SESSION_EXPIRED) === "true") {
    await clearTokens(request.cookies);

    return { newTokens: null, shouldClearCookies: true };
  }

  const tokens = await getTokens(request.cookies);
  if (!tokens.accessToken && tokens.refreshToken && !isPrefetchRequest(request)) {
    try {
      const newTokens = await refreshSession(tokens.refreshToken);
      await setTokens(newTokens, request.cookies);

      return { newTokens, shouldClearCookies: false };
    } catch (error) {
      if (isUnauthorizedError(error)) {
        await clearTokens(request.cookies);

        return { newTokens: null, shouldClearCookies: true };
      }
    }
  }
  return { newTokens: null, shouldClearCookies: false };
}

function handleApiRoute(request: NextRequest, isExpired: boolean) {
  if (isExpired) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.next({ request });
}

function handlePageRoute(request: NextRequest) {
  const i18nResponse = handleI18nRouting(request);

  if (i18nResponse.headers.get("location")) {
    return i18nResponse;
  }

  const { pathname, search } = request.nextUrl;
  const { locale, path } = extractLocaleAndPath(pathname);

  const isAuthenticated =
    request.cookies.has(COOKIE_KEYS.ACCESS_TOKEN) || request.cookies.has(COOKIE_KEYS.REFRESH_TOKEN);

  const currentRoute = routeMatcher.findMatchingRoute(path);

  // Case A: Đã đăng nhập nhưng cố vào trang Guest (Login/Register)
  if (isAuthenticated && currentRoute?.access === "guest") {
    return NextResponse.redirect(
      new URL(`/${locale}${ROUTER_REDIRECTS.authenticated}`, request.url),
    );
  }

  // Case B: Chưa đăng nhập mà cố vào trang Private (Following, Settings, etc.)
  if (!isAuthenticated && currentRoute?.access === "private") {
    const guestUrl = new URL(`/${locale}${ROUTER_REDIRECTS.unauthenticated}`, request.url);
    guestUrl.searchParams.set(QUERY_PARAMS_KEYS.CALLBACK_URL, `${path}${search}`);

    return NextResponse.redirect(guestUrl);
  }

  return i18nResponse;
}

export async function proxy(request: NextRequest) {
  const newGuestId = await ensureGuestId(request.cookies, isPrefetchRequest(request));
  const { newTokens, shouldClearCookies } = await syncRequestSession(request);

  const response = request.nextUrl.pathname.startsWith(appConfig.apiPrefix)
    ? handleApiRoute(request, shouldClearCookies)
    : handlePageRoute(request);

  if (newGuestId) {
    await setGuestId(newGuestId, response.cookies);
  }

  if (newTokens) {
    await setTokens(newTokens, response.cookies);
  } else if (shouldClearCookies) {
    await clearTokens(response.cookies);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\..*).*)",
    {
      source: "/api/v1/:path*",
      has: [{ type: "cookie", key: "refresh_token" }],
      missing: [{ type: "cookie", key: "access_token" }],
    },
  ],
};
