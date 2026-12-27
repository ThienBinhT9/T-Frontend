import { resolveDefaultAdapter } from "./adapters";
import {
  BASE_RETRY_DELAY_MS,
  DEFAULT_RETRY_COUNT,
  DEFAULT_TIMEOUT_MS,
  IDEMPOTENT_METHODS,
  MAX_RETRY_DELAY_MS,
  NETWORK_HEADERS,
} from "./constants";
import { normalizeError, normalizeSuccess, parseResponseBody } from "./response";
import type {
  IApiSuccess,
  IHttpClientConfig,
  IHttpRequestOptions,
  THttpMethod,
  TQueryParams,
} from "./types";

function getRetryDelay(attempt: number, baseDelayMs: number): number {
  const exponential = Math.min(MAX_RETRY_DELAY_MS, baseDelayMs * 2 ** (attempt - 1));
  return exponential + Math.floor(Math.random() * Math.max(1, Math.floor(exponential * 0.25)));
}

export function buildRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function buildRequestUrl(baseUrl: string, endpoint: string, params?: TQueryParams): string {
  const fullPath = /^https?:\/\//i.test(endpoint)
    ? endpoint
    : `${baseUrl.replace(/\/+$/, "")}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  if (!params) return fullPath;

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;

    if (Array.isArray(value)) {
      value.forEach((item) => searchParams.append(key, String(item)));
    } else {
      searchParams.set(key, String(value));
    }
  }

  const qs = searchParams.toString();
  return qs ? `${fullPath}${fullPath.includes("?") ? "&" : "?"}${qs}` : fullPath;
}

export function createHttpClient(config: IHttpClientConfig) {
  const fetcher = config.fetcher ?? ((url, initial) => globalThis.fetch(url, initial));

  async function request<TData = unknown>(
    method: THttpMethod,
    endpoint: string,
    options: IHttpRequestOptions = {},
  ): Promise<IApiSuccess<TData>> {
    const id = buildRequestId();
    const adapter = config.adapter ?? (await resolveDefaultAdapter());

    const requestHeaders = new Headers({
      [NETWORK_HEADERS.REQUEST_ID]: id, //chú ý
    });
    await adapter.buildHeaders(requestHeaders, options.headers);

    let requestBody: BodyInit | undefined;
    if (options.body !== undefined && options.body !== null) {
      if (
        typeof options.body === "string" ||
        options.body instanceof Blob ||
        options.body instanceof FormData ||
        options.body instanceof URLSearchParams
      ) {
        requestBody = options.body;
      } else {
        if (!requestHeaders.has(NETWORK_HEADERS.CONTENT_TYPE)) {
          requestHeaders.set(NETWORK_HEADERS.CONTENT_TYPE, "application/json");
        }

        requestBody = JSON.stringify(options.body);
      }
    }

    const requestUrl = buildRequestUrl(adapter.baseUrl, endpoint, options.params);

    const maxRetries = IDEMPOTENT_METHODS.includes(method)
      ? (options.retries ?? DEFAULT_RETRY_COUNT)
      : 0;

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        const signal =
          options.signal ?? AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

        const response = await fetcher(requestUrl, {
          ...options,
          signal,
          method,
          body: requestBody,
          headers: requestHeaders,
        });
        const responseBody = await parseResponseBody(response);

        if (!response.ok) {
          const appError = normalizeError({
            status: response.status,
            requestId: id,
            payload: responseBody,
            retryAfterHeader: response.headers.get(NETWORK_HEADERS.RETRY_AFTER),
          });

          if (response.status === 401) {
            await adapter.onUnauthorized(appError, options);
            throw appError;
          }

          if (appError.isRetryable && attempt < maxRetries) {
            await new Promise((resolve) =>
              setTimeout(resolve, getRetryDelay(attempt + 1, config.retryDelayMs)),
            );
            continue;
          }

          throw appError;
        }

        return normalizeSuccess<TData>(response.status, responseBody);
      } catch (error) {
        const appError = normalizeError({ rawError: error, requestId: id });

        if (appError.isRetryable && attempt < maxRetries) {
          await new Promise((resolve) =>
            setTimeout(resolve, getRetryDelay(attempt + 1, config.retryDelayMs)),
          );
          continue;
        }

        throw appError;
      }
    }

    throw normalizeError({ requestId: id });
  }

  return {
    request,

    get: <TData = unknown>(endpoint: string, options?: Omit<IHttpRequestOptions, "body">) =>
      request<TData>("GET", endpoint, options),

    post: <TData = unknown>(endpoint: string, options?: IHttpRequestOptions) =>
      request<TData>("POST", endpoint, options),

    put: <TData = unknown>(endpoint: string, options?: IHttpRequestOptions) =>
      request<TData>("PUT", endpoint, options),

    patch: <TData = unknown>(endpoint: string, options?: IHttpRequestOptions) =>
      request<TData>("PATCH", endpoint, options),

    delete: <TData = unknown>(endpoint: string, options?: IHttpRequestOptions) =>
      request<TData>("DELETE", endpoint, options),
  };
}

export const httpClient = createHttpClient({
  retryDelayMs: BASE_RETRY_DELAY_MS,
});
