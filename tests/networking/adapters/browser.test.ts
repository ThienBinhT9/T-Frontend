import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getQueryClient, resetBrowserQueryClient } from "@/config/query";
import { AUTH_QUERY_KEYS } from "@/modules/auth/services/query";
import {
  browserAdapter,
  handleSessionExpired,
  resetSessionExpirationGuard,
} from "@/networking/adapters/browser";
import { NETWORK_HEADERS } from "@/networking/constants";
import { normalizeError } from "@/networking/response";
import { createAppStore, resetAllSessionStores, useSystemStore } from "@/store";

describe("Networking / Browser Adapter", () => {
  const assignMock = vi.fn();

  function stubLocation(pathname: string, search = "") {
    vi.stubGlobal("window", {
      location: {
        pathname,
        search,
        assign: assignMock,
      },
    });
  }

  beforeEach(() => {
    assignMock.mockReset();
    resetSessionExpirationGuard();
    stubLocation("/en/following", "?tab=recent");
    vi.stubGlobal("document", {
      documentElement: { lang: "en" },
    });
  });

  afterEach(() => {
    resetSessionExpirationGuard();
    resetBrowserQueryClient();
    resetAllSessionStores();
    vi.unstubAllGlobals();
  });

  it("should use /api/v1 as baseUrl and never set Authorization header", async () => {
    expect(browserAdapter.baseUrl).toBe("/api/v1");

    const headers = new Headers();
    await browserAdapter.buildHeaders(headers);

    expect(headers.get(NETWORK_HEADERS.ACCEPT_LANGUAGE)).toBe("en");
    expect(headers.has(NETWORK_HEADERS.AUTHORIZATION)).toBe(false);
  });

  it("should auto-redirect and immediately wipe client state on private routes", async () => {
    const useMockDraftStore = createAppStore<{ draft: string; setDraft: (v: string) => void }>(
      { name: "browser-test-private-draft" },
      (set) => ({
        draft: "",
        setDraft: (draft) => set({ draft }),
      }),
    );

    const queryClient = getQueryClient();
    queryClient.setQueryData(AUTH_QUERY_KEYS.me, { id: "user_1", username: "trendify" });
    useMockDraftStore.getState().setDraft("Private draft");
    useSystemStore.getState().openAuthDialog();

    const error = normalizeError({ status: 401 });
    await expect(browserAdapter.onUnauthorized(error, {})).rejects.toBe(error);

    expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me)).toBeUndefined();
    expect(useMockDraftStore.getState().draft).toBe("");
    expect(useSystemStore.getState().isAuthDialogOpen).toBe(false);
    expect(assignMock).toHaveBeenCalledWith(
      "/en/login?callbackUrl=%2Ffollowing%3Ftab%3Drecent&sessionExpired=true",
    );
  });

  it("should fail-closed and redirect on unregistered routes", () => {
    stubLocation("/en/settings", "?tab=security");

    handleSessionExpired();

    expect(assignMock).toHaveBeenCalledWith(
      "/en/login?callbackUrl=%2Fsettings%3Ftab%3Dsecurity&sessionExpired=true",
    );
  });

  it("should auto-open auth dialog and preserve state (Deferred Clear) on public routes", async () => {
    stubLocation("/en");

    const useMockDraftStore = createAppStore<{ draft: string; setDraft: (v: string) => void }>(
      { name: "browser-test-public-draft" },
      (set) => ({
        draft: "",
        setDraft: (draft) => set({ draft }),
      }),
    );

    const queryClient = getQueryClient();
    queryClient.setQueryData(AUTH_QUERY_KEYS.me, { id: "user_1", username: "trendify" });
    queryClient.setQueryData(["feed"], ["post-1"]);
    useMockDraftStore.getState().setDraft("Bình luận đang viết dở");

    const error = normalizeError({ status: 401 });
    await expect(browserAdapter.onUnauthorized(error, {})).rejects.toBe(error);

    expect(useSystemStore.getState().isAuthDialogOpen).toBe(true);
    expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me)).toEqual({
      id: "user_1",
      username: "trendify",
    });
    expect(queryClient.getQueryData(["feed"])).toEqual(["post-1"]);
    expect(useMockDraftStore.getState().draft).toBe("Bình luận đang viết dở");
    expect(assignMock).not.toHaveBeenCalled();
  });

  it("should clear client state without opening dialog or redirecting on guest routes", () => {
    stubLocation("/en/login");

    const queryClient = getQueryClient();
    queryClient.setQueryData(AUTH_QUERY_KEYS.me, { id: "user_1", username: "trendify" });

    handleSessionExpired();

    expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me)).toBeUndefined();
    expect(useSystemStore.getState().isAuthDialogOpen).toBe(false);
    expect(assignMock).not.toHaveBeenCalled();
  });

  it("should respect explicit expiredAction overrides in both directions", async () => {
    stubLocation("/en/following");
    const error = normalizeError({ status: 401 });

    await expect(
      browserAdapter.onUnauthorized(error, { expiredAction: "dialog" }),
    ).rejects.toBe(error);

    expect(useSystemStore.getState().isAuthDialogOpen).toBe(true);
    expect(assignMock).not.toHaveBeenCalled();

    stubLocation("/en");
    handleSessionExpired("redirect");

    expect(useSystemStore.getState().isAuthDialogOpen).toBe(false);
    expect(assignMock).toHaveBeenCalledWith(
      "/en/login?callbackUrl=%2F&sessionExpired=true",
    );
  });

  it("should prevent concurrent 401 flood from calling window.location.assign multiple times", async () => {
    stubLocation("/en/following");
    const error = normalizeError({ status: 401 });

    await Promise.allSettled([
      browserAdapter.onUnauthorized(error, {}),
      browserAdapter.onUnauthorized(error, {}),
      browserAdapter.onUnauthorized(error, {}),
    ]);

    expect(assignMock).toHaveBeenCalledTimes(1);
  });
});
