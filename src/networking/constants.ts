export const API_ERROR_CODE = {
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
  NETWORK_ERROR: "NETWORK_ERROR",
  TIMEOUT_ERROR: "TIMEOUT_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  RATE_LIMIT: "RATE_LIMIT",
  STEP_UP_REQUIRED: "STEP_UP_REQUIRED",
  SERVER_ERROR: "SERVER_ERROR",
} as const;

export const DEFAULT_ERROR_MESSAGES = "Something went wrong!";
export const DEFAULT_SUCCESS_MESSAGE = "Success";

export const DEFAULT_TIMEOUT_MS = 15_000;
export const REFRESH_TIMEOUT_MS = 5_000;
export const DEFAULT_RETRY_COUNT = 2;
export const BASE_RETRY_DELAY_MS = 300;
export const MAX_RETRY_DELAY_MS = 5_000;

export const RETRYABLE_STATUS_CODES = [408, 500, 502, 503, 504];
export const IDEMPOTENT_METHODS = ["GET", "HEAD", "OPTIONS"];

export const NETWORK_HEADERS = {
  REQUEST_ID: "x-request-id",
  FORWARDED_FOR: "x-forwarded-for",
  GUEST_ID: "x-guest-id",
  ACCEPT_LANGUAGE: "accept-language",
  CONTENT_TYPE: "content-type",
  COOKIE: "cookie",
  RETRY_AFTER: "retry-after",
  AUTHORIZATION: "authorization",
  USER_AGENT: "user-agent",
} as const;
