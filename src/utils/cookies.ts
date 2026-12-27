import { COOKIE_KEYS, COOKIE_MAX_AGE, COOKIE_OPTIONS } from "@/constants/cookies";
import type { TCookieKey, ICookieOptions, TCookieStore } from "@/types/cookies";

// ============================================================================
// 1. CLIENT COOKIES (Browser document.cookie)
// ============================================================================

export function getClientCookie(name: TCookieKey) {
  if (typeof document === "undefined") return null;

  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function deleteClientCookie(name: TCookieKey, path = COOKIE_OPTIONS.path) {
  if (typeof document === "undefined") return;

  document.cookie = `${name}=; path=${path}; max-age=0; SameSite=${COOKIE_OPTIONS.sameSite}`;
}

export function setClientCookie(name: TCookieKey, value: string, options?: ICookieOptions) {
  if (typeof document === "undefined") return;

  const path = options?.path ?? COOKIE_OPTIONS.path;
  const secure = options?.secure ?? COOKIE_OPTIONS.secure;
  const maxAge = options?.maxAge;
  const sameSite = options?.sameSite ?? COOKIE_OPTIONS.sameSite;

  let cookieString = `${name}=${encodeURIComponent(value)}; path=${path}; SameSite=${sameSite}`;
  if (secure) cookieString += "; Secure";
  if (maxAge) cookieString += `; max-age=${maxAge}`;

  document.cookie = cookieString;
}

// ============================================================================
// 2. SERVER COOKIES (Next.js Server / Proxy / Server Actions)
// ============================================================================

async function getServerCookieStore(): Promise<TCookieStore> {
  if (typeof window === "undefined") {
    const { cookies } = await import("next/headers");

    return await cookies();
  }

  throw new Error("Server cookie utilities can only be called on the server.");
}

export async function getServerCookie(name: TCookieKey, cookieStore?: Pick<TCookieStore, "get">) {
  const store = cookieStore ?? (await getServerCookieStore());
  return store.get(name)?.value;
}

export async function setServerCookie(
  name: TCookieKey,
  value: string,
  options?: ICookieOptions,
  cookieStore?: Pick<TCookieStore, "set">,
): Promise<void> {
  const store = cookieStore ?? (await getServerCookieStore());
  store.set({
    name,
    value,
    ...COOKIE_OPTIONS,
    ...options,
  });
}

export async function deleteServerCookie(
  name: TCookieKey,
  cookieStore?: Pick<TCookieStore, "delete">,
) {
  const store = cookieStore ?? (await getServerCookieStore());
  store.delete(name);
}

// ============================================================================
// 3. GUEST ID COOKIE (Anonymous Identifier)
// ============================================================================
function createGuestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `guest_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function getGuestId(cookieStore?: Pick<TCookieStore, "get">) {
  return getServerCookie(COOKIE_KEYS.GUEST_ID, cookieStore);
}

export async function setGuestId(guestId: string, cookieStore?: Pick<TCookieStore, "set">) {
  await setServerCookie(
    COOKIE_KEYS.GUEST_ID,
    guestId,
    { maxAge: COOKIE_MAX_AGE.GUEST },
    cookieStore,
  );
}

export async function ensureGuestId(
  cookieStore: Pick<TCookieStore, "get" | "set">,
  skip = false,
): Promise<string | null> {
  if (skip) return null;

  const existing = await getGuestId(cookieStore);
  if (existing) return null;

  const newGuestId = createGuestId();
  await setGuestId(newGuestId, cookieStore);

  return newGuestId;
}
