import { AUTH_ROUTES } from "../routes";
import type { IUser, TUserType } from "../types";

const GUEST_PATHS = new Set<string>(Object.values(AUTH_ROUTES).map((route) => route.path));

export function getUserType(user?: IUser | null): TUserType {
  return user?.id ? "standard" : "anonymous";
}

export function resolveSafeCallbackUrl(rawUrl?: string | null, fallback = "/"): string {
  if (!rawUrl) return fallback;

  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }

  const [pathnameOnly] = trimmed.split(/[?#]/);
  if (GUEST_PATHS.has(pathnameOnly)) {
    return fallback;
  }

  return trimmed;
}
