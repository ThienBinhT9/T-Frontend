import type { ITokens, TFetchFn } from "./types";
import { buildRequestId, buildRequestUrl } from "./http";
import { appConfig } from "@/config/app";
import {
  API_ERROR_CODE,
  DEFAULT_ERROR_MESSAGES,
  NETWORK_HEADERS,
  REFRESH_TIMEOUT_MS,
} from "./constants";
import { normalizeError, normalizeSuccess, parseResponseBody } from "./response";
import { TCookieStore } from "@/types/cookies";
import { COOKIE_KEYS, COOKIE_MAX_AGE } from "@/constants/cookies";
import { deleteServerCookie, getServerCookie, setServerCookie } from "@/utils/cookies";

export async function getTokens(cookieStore?: Pick<TCookieStore, "get">) {
  const [accessToken, refreshToken] = await Promise.all([
    getServerCookie(COOKIE_KEYS.ACCESS_TOKEN, cookieStore),
    getServerCookie(COOKIE_KEYS.REFRESH_TOKEN, cookieStore),
  ]);

  return { accessToken, refreshToken };
}

export async function setTokens(tokens: ITokens, cookieStore?: Pick<TCookieStore, "set">) {
  await Promise.all([
    setServerCookie(
      COOKIE_KEYS.ACCESS_TOKEN,
      tokens.accessToken,
      { maxAge: COOKIE_MAX_AGE.ACCESS },
      cookieStore,
    ),
    setServerCookie(
      COOKIE_KEYS.REFRESH_TOKEN,
      tokens.refreshToken,
      { maxAge: COOKIE_MAX_AGE.REFRESH },
      cookieStore,
    ),
  ]);
}

export async function clearTokens(cookieStore?: Pick<TCookieStore, "delete">) {
  await Promise.all([
    deleteServerCookie(COOKIE_KEYS.ACCESS_TOKEN, cookieStore),
    deleteServerCookie(COOKIE_KEYS.REFRESH_TOKEN, cookieStore),
  ]);
}

const inflightRefreshes = new Map<string, Promise<ITokens>>();

async function handleRefreshSession(
  refreshToken: string,
  fetcher: TFetchFn = (url, init) => globalThis.fetch(url, init),
) {
  const refreshId = buildRequestId();
  const refreshUrl = buildRequestUrl(appConfig.serverApiUrl, "auth/refresh");

  const refreshHeaders = new Headers({
    [NETWORK_HEADERS.CONTENT_TYPE]: "application/json",
    [NETWORK_HEADERS.REQUEST_ID]: refreshId,
  });

  try {
    const response = await fetcher(refreshUrl, {
      method: "POST",
      headers: refreshHeaders,
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
      cache: "no-store",
    });

    const responseBody = await parseResponseBody(response);

    if (!response.ok) {
      throw normalizeError({
        status: response.status,
        requestId: refreshId,
        payload: responseBody,
      });
    }

    const { data } = normalizeSuccess<ITokens>(response.status, responseBody);

    if (!data?.accessToken || !data?.refreshToken) {
      throw normalizeError({
        status: 500,
        requestId: refreshId,
        payload: {
          code: API_ERROR_CODE.SERVER_ERROR,
          message: DEFAULT_ERROR_MESSAGES,
        },
      });
    }

    return data;
  } catch (error) {
    throw normalizeError({ rawError: error, requestId: refreshId });
  }
}

export async function refreshSession(refreshToken: string, fetcher?: TFetchFn): Promise<ITokens> {
  const existing = inflightRefreshes.get(refreshToken);
  if (existing) return existing;

  const refreshPromise = handleRefreshSession(refreshToken, fetcher).finally(() => {
    inflightRefreshes.delete(refreshToken);
  });

  inflightRefreshes.set(refreshToken, refreshPromise);
  return refreshPromise;
}
