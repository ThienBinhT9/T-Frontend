import type { API_ERROR_CODE } from "./constants";
import { AppApiError } from "./response";

export type TApiErrorCode = (typeof API_ERROR_CODE)[keyof typeof API_ERROR_CODE];

export type THttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";

export type TQueryParams = Record<
  string,
  string | number | boolean | ReadonlyArray<string | number | boolean> | undefined | null
>;

export type TFetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export interface IApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  nextCursor: string | null;
}

export interface IApiSuccess<TData = unknown> {
  status: number;
  message: string;
  data: TData;
  meta: IApiMeta | null;
}

export interface IApiError {
  status: number;
  code: TApiErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
  requestId?: string;
  retryAfterMs?: number | null;
  isRetryable?: boolean;
  cause?: unknown;
}

export type TExpiredAction = "redirect" | "dialog" | "none";

export interface IHttpRequestOptions extends Omit<RequestInit, "body" | "method"> {
  params?: TQueryParams;
  body?: unknown;
  timeoutMs?: number;
  retries?: number;
  skipAuthRefresh?: boolean;
  expiredAction?: TExpiredAction;
}

export interface IHttpAdapter {
  baseUrl: string;
  buildHeaders(headers: Headers, customHeaders?: HeadersInit): Promise<void>;
  onUnauthorized(error: AppApiError, options: IHttpRequestOptions): Promise<never> | never;
}

export interface IHttpClientConfig {
  retryDelayMs: number;
  fetcher?: TFetchFn;
  adapter?: IHttpAdapter;
}

export interface ITokens {
  accessToken: string;
  refreshToken: string;
}
