import { PAGINATION_LIMITS } from "@/constants/pagination";
import {
  API_ERROR_CODE,
  DEFAULT_ERROR_MESSAGES,
  DEFAULT_SUCCESS_MESSAGE,
  NETWORK_HEADERS,
  RETRYABLE_STATUS_CODES,
} from "./constants";
import type { IApiError, IApiMeta, IApiSuccess, TApiErrorCode } from "./types";

export class AppApiError extends Error {
  readonly code: TApiErrorCode;
  readonly status: number;
  readonly requestId: string;
  readonly fieldErrors: Record<string, string[]>;
  readonly isRetryable: boolean;
  readonly retryAfterMs: number | null;

  constructor(init: IApiError) {
    super(init.message, init.cause ? { cause: init.cause } : undefined);
    this.name = "AppApiError";
    this.status = init.status;
    this.code = init.code;
    this.fieldErrors = init.fieldErrors ?? {};
    this.requestId = init.requestId ?? "";
    this.retryAfterMs = init.retryAfterMs ?? null;
    this.isRetryable = init.isRetryable ?? false;
    Object.setPrototypeOf(this, AppApiError.prototype);
  }
}

export function isAppApiError(error: unknown): error is AppApiError {
  return error instanceof AppApiError;
}

export function isRateLimitError(
  error: unknown,
): error is AppApiError & { readonly code: typeof API_ERROR_CODE.RATE_LIMIT } {
  return isAppApiError(error) && (error.status === 429 || error.code === API_ERROR_CODE.RATE_LIMIT);
}

export function isUnauthorizedError(
  error: unknown,
): error is AppApiError & { readonly code: typeof API_ERROR_CODE.UNAUTHORIZED } {
  return (
    isAppApiError(error) && (error.status === 401 || error.code === API_ERROR_CODE.UNAUTHORIZED)
  );
}

export function isStepUpRequiredError(
  error: unknown,
): error is AppApiError & { readonly code: typeof API_ERROR_CODE.STEP_UP_REQUIRED } {
  return isAppApiError(error) && error.code === API_ERROR_CODE.STEP_UP_REQUIRED;
}

export async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;

  const contentType = response.headers.get(NETWORK_HEADERS.CONTENT_TYPE) ?? "";
  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  const text = await response.text().catch(() => "");
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function normalizeMeta(meta: unknown): IApiMeta | null {
  if (!meta || typeof meta !== "object") return null;

  const raw = meta as Partial<IApiMeta>;
  return {
    page: Number(raw.page ?? 1),
    limit: Number(raw.limit ?? PAGINATION_LIMITS.PAGINATION_LIMIT),
    total: Number(raw.total ?? 0),
    totalPages: Number(raw.totalPages ?? 0),
    nextCursor: raw.nextCursor ?? null,
  };
}

export function normalizeSuccess<TData = unknown>(
  status: number,
  payload?: unknown,
): IApiSuccess<TData> {
  if (payload === undefined || payload === null) {
    return {
      status,
      message: DEFAULT_SUCCESS_MESSAGE,
      data: null as TData,
      meta: null,
    };
  }

  if (typeof payload !== "object" || Array.isArray(payload)) {
    return {
      status,
      message: DEFAULT_SUCCESS_MESSAGE,
      data: payload as TData,
      meta: null,
    };
  }

  const raw = payload as Record<string, unknown>;
  const hasDataKey = "data" in raw;

  return {
    status,
    message: typeof raw.message === "string" ? raw.message : DEFAULT_SUCCESS_MESSAGE,
    data: (hasDataKey ? (raw.data ?? null) : payload) as TData,
    meta: normalizeMeta(raw.meta),
  };
}

function extractErrorPayload(payload: unknown) {
  if (!payload || typeof payload !== "object") return {};

  const outer = payload as Record<string, unknown>;
  const raw =
    outer.error && typeof outer.error === "object" && !Array.isArray(outer.error)
      ? (outer.error as Record<string, unknown>)
      : outer;

  return {
    code: typeof raw.code === "string" ? raw.code : undefined,
    message: typeof raw.message === "string" ? raw.message : undefined,
    fieldErrors:
      raw.fieldErrors && typeof raw.fieldErrors === "object"
        ? (raw.fieldErrors as Record<string, string[]>)
        : undefined,
  };
}

function normalizeRetryAfterMs(retryAfterHeader?: string | null): number | null {
  if (!retryAfterHeader) return null;

  const seconds = Number(retryAfterHeader.trim());
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.round(seconds * 1000);
  }

  const dateMs = Date.parse(retryAfterHeader.trim());

  return !Number.isNaN(dateMs) ? Math.max(0, dateMs - Date.now()) : null;
}

function normalizeErrorCode(status: number, payloadCode?: string): TApiErrorCode {
  if (payloadCode && payloadCode in API_ERROR_CODE) {
    return API_ERROR_CODE[payloadCode as keyof typeof API_ERROR_CODE];
  }

  if (status === 400) return API_ERROR_CODE.VALIDATION_ERROR;
  if (status === 401) return API_ERROR_CODE.UNAUTHORIZED;
  if (status === 403) return API_ERROR_CODE.FORBIDDEN;
  if (status === 404) return API_ERROR_CODE.NOT_FOUND;
  if (status === 408) return API_ERROR_CODE.TIMEOUT_ERROR;
  if (status === 422) return API_ERROR_CODE.VALIDATION_ERROR;
  if (status === 429) return API_ERROR_CODE.RATE_LIMIT;
  if (status >= 500) return API_ERROR_CODE.SERVER_ERROR;

  return API_ERROR_CODE.UNKNOWN_ERROR;
}

export function normalizeError(input: {
  status?: number;
  payload?: unknown;
  retryAfterHeader?: string | null;
  requestId?: string;
  rawError?: unknown;
}): AppApiError {
  if (isAppApiError(input.rawError)) return input.rawError;

  if (input.rawError instanceof Error) {
    const isTimeout =
      input.rawError.name === "TimeoutError" || input.rawError.name === "AbortError";

    return new AppApiError({
      message: DEFAULT_ERROR_MESSAGES,
      status: 0,
      code: isTimeout ? API_ERROR_CODE.TIMEOUT_ERROR : API_ERROR_CODE.NETWORK_ERROR,
      requestId: input.requestId,
      isRetryable: true,
      cause: input.rawError,
    });
  }

  const status = input.status ?? 0;
  const errorPayload = extractErrorPayload(input.payload);
  const errorCode = normalizeErrorCode(status, errorPayload.code);

  return new AppApiError({
    message: errorPayload.message || DEFAULT_ERROR_MESSAGES,
    status,
    code: errorCode,
    fieldErrors: errorPayload.fieldErrors,
    requestId: input.requestId,
    retryAfterMs: normalizeRetryAfterMs(input.retryAfterHeader),
    isRetryable: RETRYABLE_STATUS_CODES.includes(status),
  });
}

export async function runServerAction<TData = null>(
  fn: () => Promise<IApiSuccess<TData> | void>,
): Promise<IApiSuccess<TData> | IApiError> {
  try {
    const result = await fn();
    return result ?? normalizeSuccess<TData>(200, null);
  } catch (error) {
    const appError = normalizeError({ rawError: error });
    return { ...appError, message: appError.message };
  }
}

export async function unwrapServerAction<TData>(
  actionPromise: Promise<IApiSuccess<TData> | IApiError>,
): Promise<IApiSuccess<TData>> {
  const result = await actionPromise;
  if ("code" in result) throw new AppApiError(result);

  return result;
}
