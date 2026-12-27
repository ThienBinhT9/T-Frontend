import React from "react";
import { renderToString } from "react-dom/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import MainLayout from "@/app/[locale]/(main)/layout";
import { appConfig } from "@/config/app";
import { getQueryClient, makeQueryClient, resetBrowserQueryClient } from "@/config/query";
import { COOKIE_KEYS } from "@/constants/cookies";
import type { IUser } from "@/modules/auth";
import {
  useAuthDialog,
  useCurrentUser,
  useRequireAuth,
} from "@/modules/auth/hooks";
import * as authActionsModule from "@/modules/auth/services/actions";
import { authApi } from "@/modules/auth/services/api";
import { authQueries } from "@/modules/auth/services/query";
import {
  browserAdapter,
  resetSessionExpirationGuard,
} from "@/networking/adapters/browser";
import { serverAdapter } from "@/networking/adapters/server";
import { NETWORK_HEADERS } from "@/networking/constants";
import { normalizeError, normalizeSuccess } from "@/networking/response";
import { proxy } from "@/proxy";
import { QueryProvider } from "@/providers";
import { createPersistedStore, resetAllSessionStores, useSystemStore } from "@/store";
import type { ICookieOptions, TCookieKey, TCookieStore } from "@/types/cookies";

const { mockPush, mockRefresh, cookieJar, currentServerQueryClient } = vi.hoisted(() => {
  const jar = new Map<string, string>();
  const store = {
    get: (name: string) => {
      const value = jar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
    set: (...args: unknown[]) => {
      const first = args[0];
      if (typeof first === "object" && first !== null && "name" in first && "value" in first) {
        const opts = first as { name: TCookieKey; value: string };
        jar.set(opts.name, opts.value);
      }
    },
    delete: (name: string) => {
      jar.delete(name);
    },
  } as unknown as TCookieStore;

  return {
    mockPush: vi.fn(),
    mockRefresh: vi.fn(),
    cookieJar: { jar, store },
    currentServerQueryClient: {
      instance: undefined as ReturnType<typeof makeQueryClient> | undefined,
    },
  };
});

vi.mock("@/utils/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: mockRefresh,
  }),
  redirect: vi.fn(),
  getPathname: ({
    locale,
    href,
  }: {
    locale: string;
    href: { pathname: string; query?: Record<string, string> };
  }) => {
    const qs = href.query ? `?${new URLSearchParams(href.query).toString()}` : "";
    return `/${locale}${href.pathname}${qs}`;
  },
}));

vi.mock("next-intl/server", () => ({
  getLocale: () => Promise.resolve("vi"),
  getRequestConfig: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: () => Promise.resolve(new Headers()),
  cookies: () => Promise.resolve(cookieJar.store),
}));

vi.mock("@/utils/cookies", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/utils/cookies")>();
  return {
    ...actual,
    getServerCookie: (name: TCookieKey, store = cookieJar.store) =>
      actual.getServerCookie(name, store),
    setServerCookie: (
      name: TCookieKey,
      value: string,
      options?: ICookieOptions,
      store = cookieJar.store,
    ) => actual.setServerCookie(name, value, options, store),
    deleteServerCookie: (name: TCookieKey, store = cookieJar.store) =>
      actual.deleteServerCookie(name, store),
  };
});

vi.mock("@/config/query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/config/query")>();
  return {
    ...actual,
    getQueryClient: () => {
      if (typeof window === "undefined" && currentServerQueryClient.instance) {
        return currentServerQueryClient.instance;
      }
      return actual.getQueryClient();
    },
  };
});

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (idx) => Array.from(map.keys())[idx] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe("Integration / End-to-End Identity (`guest_id` + JWT) & Session Lifecycle (US-01..US-05)", () => {
  const userA: IUser = {
    id: "usr_a",
    email: "a@trendify.vn",
    username: "buyer_a",
    fullName: "Buyer A",
  };

  const userB: IUser = {
    id: "usr_b",
    email: "b@trendify.vn",
    username: "buyer_b",
    fullName: "Buyer B",
  };

  beforeEach(() => {
    cookieJar.jar.clear();
    mockPush.mockReset();
    mockRefresh.mockReset();
    resetSessionExpirationGuard();
  });

  afterEach(() => {
    currentServerQueryClient.instance = undefined;
    resetSessionExpirationGuard();
    resetBrowserQueryClient();
    resetAllSessionStores();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("US-01 & US-02: provisions guest_id in 0ms, sends x-guest-id only when anonymous, and hydrates Standard User via MainLayout", async () => {
    // 1. First visit by Anonymous User -> proxy provisions guest_id
    const firstReq = new NextRequest("http://localhost:3000/vi");
    const firstRes = await proxy(firstReq);
    const provisionedGuestId = firstRes.cookies.get(COOKIE_KEYS.GUEST_ID)?.value;
    expect(provisionedGuestId).toBeTruthy();

    cookieJar.jar.set(COOKIE_KEYS.GUEST_ID, provisionedGuestId!);

    // serverAdapter attaches x-guest-id (and NO Authorization) when anonymous
    const anonHeaders = new Headers();
    await serverAdapter.buildHeaders(anonHeaders);
    expect(anonHeaders.get(NETWORK_HEADERS.GUEST_ID)).toBe(provisionedGuestId);
    expect(anonHeaders.has(NETWORK_HEADERS.AUTHORIZATION)).toBe(false);

    // MainLayout for Anonymous makes 0 getMe calls
    currentServerQueryClient.instance = makeQueryClient();
    const getMeSpy = vi.spyOn(authApi, "getMe");
    const anonLayout = await MainLayout({
      children: <div data-testid="anon">Home</div>,
    });
    renderToString(<QueryProvider>{anonLayout}</QueryProvider>);
    expect(getMeSpy).not.toHaveBeenCalled();

    // 2. Standard User logs in -> serverAdapter sends Bearer ONLY (no x-guest-id)
    cookieJar.jar.set(COOKIE_KEYS.ACCESS_TOKEN, "jwt_user_a");
    const authHeaders = new Headers();
    await serverAdapter.buildHeaders(authHeaders);
    expect(authHeaders.get(NETWORK_HEADERS.AUTHORIZATION)).toBe("Bearer jwt_user_a");
    expect(authHeaders.has(NETWORK_HEADERS.GUEST_ID)).toBe(false);

    // MainLayout prefetches getMe once and hydrates into useCurrentUser()
    currentServerQueryClient.instance = makeQueryClient();
    getMeSpy.mockResolvedValueOnce(normalizeSuccess<IUser>(200, { data: userA }));

    function UserProbe() {
      const { user, userType } = useCurrentUser();
      return <span>{`${userType}:${user?.username}`}</span>;
    }

    await MainLayout({ children: <UserProbe /> });
    const dehydratedState = dehydrate(currentServerQueryClient.instance!);

    vi.stubGlobal("window", {});
    const html = renderToString(
      <QueryProvider>
        <HydrationBoundary state={dehydratedState}>
          <UserProbe />
        </HydrationBoundary>
      </QueryProvider>,
    );
    expect(getMeSpy).toHaveBeenCalledTimes(1);
    expect(html).toContain("standard:buyer_a");
  });

  it("US-03: wipes persisted Zustand + Query cache and redirects exactly once on 401 flood at /vi/following while preserving guest_id", async () => {
    const localStorageMock = createMemoryStorage();
    const assignMock = vi.fn();
    vi.stubGlobal("window", {
      localStorage: localStorageMock,
      location: { pathname: "/vi/following", search: "", assign: assignMock },
    });

    const storageKey = `${appConfig.appName}:e2e-persisted-cart`;
    const useCartDraft = createPersistedStore<{ items: string[]; setItems: (v: string[]) => void }>(
      { name: "e2e-persisted-cart", version: 1 },
      (set) => ({ items: [], setItems: (items) => set({ items }) }),
    );
    await useCartDraft.persist.rehydrate();
    useCartDraft.getState().setItems(["shoe-1"]);
    expect(localStorageMock.getItem(storageKey)).toContain("shoe-1");

    getQueryClient().setQueryData(
      authQueries.me().queryKey,
      normalizeSuccess<IUser>(200, { data: userA }),
    );

    const err401 = normalizeError({ status: 401 });
    await Promise.allSettled([
      browserAdapter.onUnauthorized(err401, {}),
      browserAdapter.onUnauthorized(err401, {}),
      browserAdapter.onUnauthorized(err401, {}),
    ]);

    expect(assignMock).toHaveBeenCalledTimes(1);
    expect(assignMock).toHaveBeenCalledWith(
      "/vi/login?callbackUrl=%2Ffollowing&sessionExpired=true",
    );
    expect(getQueryClient().getQueryData(authQueries.me().queryKey)).toBeUndefined();
    expect(useCartDraft.getState().items).toEqual([]);
    expect(localStorageMock.getItem(storageKey)).toBeNull();

    // Navigating to /vi/login?sessionExpired=true clears JWT cookies but preserves guest_id!
    vi.unstubAllGlobals();
    const loginExpiredReq = new NextRequest(
      "http://localhost:3000/vi/login?sessionExpired=true",
      {
        headers: {
          cookie: `${COOKIE_KEYS.ACCESS_TOKEN}=expired_at; ${COOKIE_KEYS.REFRESH_TOKEN}=expired_rt; ${COOKIE_KEYS.GUEST_ID}=guest_keep_me`,
        },
      },
    );
    const loginRes = await proxy(loginExpiredReq);
    expect(loginRes.cookies.get(COOKIE_KEYS.ACCESS_TOKEN)?.value).toBe("");
    expect(loginRes.cookies.get(COOKIE_KEYS.REFRESH_TOKEN)?.value).toBe("");
    expect(loginRes.cookies.get(COOKIE_KEYS.GUEST_ID)).toBeUndefined();
    expect(loginExpiredReq.cookies.get(COOKIE_KEYS.GUEST_ID)?.value).toBe("guest_keep_me");
  });

  it("US-04 & US-05: handles public Deferred Clear (A->A, A->B, Dismiss) and Anonymous Sidebar useRequireAuth navigation", async () => {
    const assignMock = vi.fn();
    const localStorageMock = createMemoryStorage();
    vi.stubGlobal("window", {
      localStorage: localStorageMock,
      location: { pathname: "/vi", search: "", assign: assignMock },
    });

    cookieJar.jar.set(COOKIE_KEYS.GUEST_ID, "guest_365d");
    cookieJar.jar.set(COOKIE_KEYS.ACCESS_TOKEN, "ghost_at");
    cookieJar.jar.set(COOKIE_KEYS.REFRESH_TOKEN, "ghost_rt");

    const clearActionSpy = vi.spyOn(authActionsModule, "clearSessionCookiesAction");

    let dialog!: ReturnType<typeof useAuthDialog>;
    let requireAuth!: ReturnType<typeof useRequireAuth>;

    function AppShellProbe() {
      dialog = useAuthDialog();
      requireAuth = useRequireAuth();
      return null;
    }

    const rerender = () =>
      renderToString(
        <QueryProvider>
          <AppShellProbe />
        </QueryProvider>,
      );

    // 1. Standard User A on /vi gets 401 -> Deferred Clear opens Modal with isSessionExpired=true
    getQueryClient().setQueryData(
      authQueries.me().queryKey,
      normalizeSuccess<IUser>(200, { data: userA }),
    );
    getQueryClient().setQueryData(["feed", "for-you"], ["post-1"]);

    await expect(browserAdapter.onUnauthorized(normalizeError({ status: 401 }), {})).rejects.toMatchObject({
      status: 401,
    });
    rerender();

    expect(useSystemStore.getState().isAuthDialogOpen).toBe(true);
    expect(dialog.isSessionExpired).toBe(true);
    expect(getQueryClient().getQueryData(["feed", "for-you"])).toEqual(["post-1"]);
    expect(assignMock).not.toHaveBeenCalled();

    // Switch A -> B wipes ["feed", "for-you"] and sets User B
    dialog.handleLoginSuccess(normalizeSuccess<IUser>(200, { data: userB }));
    expect(getQueryClient().getQueryData(["feed", "for-you"])).toBeUndefined();
    expect(getQueryClient().getQueryData(authQueries.me().queryKey)?.data).toEqual(userB);

    // User B expires and clicks Dismiss -> clears client state + deletes Ghost JWT cookies (keeps guest_id!)
    useSystemStore.getState().openAuthDialog();
    rerender();
    await dialog.handleDismiss();

    expect(clearActionSpy).toHaveBeenCalledTimes(1);
    expect(cookieJar.jar.has(COOKIE_KEYS.ACCESS_TOKEN)).toBe(false);
    expect(cookieJar.jar.has(COOKIE_KEYS.REFRESH_TOKEN)).toBe(false);
    expect(cookieJar.jar.get(COOKIE_KEYS.GUEST_ID)).toBe("guest_365d");

    // 2. US-05: Now Anonymous User clicks Sidebar "/following" via useRequireAuth
    rerender();
    expect(dialog.isSessionExpired).toBe(false);

    const allowed = requireAuth(() => mockPush("/following"));
    expect(allowed).toBe(false);
    expect(mockPush).not.toHaveBeenCalled();
    expect(useSystemStore.getState().isAuthDialogOpen).toBe(true);

    // Login completes -> automatically navigates to "/following"!
    dialog.handleLoginSuccess(normalizeSuccess<IUser>(200, { data: userA }));
    expect(mockPush).toHaveBeenCalledWith("/following");
  });
});
