import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getQueryClient, resetBrowserQueryClient } from "@/config/query";
import { useAppMutation } from "@/hooks/useAppMutation";
import type { IUser } from "@/modules/auth";
import {
  useAuthDialog,
  useAuthSession,
  useCurrentUser,
  useRequireAuth,
} from "@/modules/auth/hooks";
import { useAuthDialog as useAuthDialogDirect } from "@/modules/auth/hooks/useAuthDialog";
import { useAuthSession as useAuthSessionDirect } from "@/modules/auth/hooks/useAuthSession";
import { useCurrentUser as useCurrentUserDirect } from "@/modules/auth/hooks/useCurrentUser";
import { useRequireAuth as useRequireAuthDirect } from "@/modules/auth/hooks/useRequireAuth";
import * as authActionsModule from "@/modules/auth/services/actions";
import { authApi } from "@/modules/auth/services/api";
import { authMutations, authQueries } from "@/modules/auth/services/query";
import { normalizeSuccess } from "@/networking/response";
import { QueryProvider } from "@/providers";
import { createAppStore, resetAllSessionStores, useSystemStore } from "@/store";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("@/utils/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: mockRefresh,
  }),
}));

describe("Auth Module / Hooks (useCurrentUser, useRequireAuth, useAuthSession, useAuthDialog)", () => {
  const userA: IUser = {
    id: "usr_a",
    email: "a@trendify.vn",
    username: "user_a",
    fullName: "User A",
  };

  const userB: IUser = {
    id: "usr_b",
    email: "b@trendify.vn",
    username: "user_b",
    fullName: "User B",
  };

  const buildMeSuccess = (user: IUser) => normalizeSuccess<IUser>(200, { data: user });

  function stubBrowserLocation(pathname: string, search = "") {
    vi.stubGlobal("window", {
      location: {
        pathname,
        search,
      },
    });
  }

  beforeEach(() => {
    mockPush.mockReset();
    mockReplace.mockReset();
    mockRefresh.mockReset();
    stubBrowserLocation("/vi", "");
  });

  afterEach(() => {
    resetBrowserQueryClient();
    resetAllSessionStores();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function mountHooks() {
    let currentUserState!: ReturnType<typeof useCurrentUser>;
    let requireAuthFn!: ReturnType<typeof useRequireAuth>;
    let sessionState!: ReturnType<typeof useAuthSession>;
    let dialogState!: ReturnType<typeof useAuthDialog>;

    function Probe() {
      currentUserState = useCurrentUser();
      requireAuthFn = useRequireAuth();
      sessionState = useAuthSession();
      dialogState = useAuthDialog();
      return null;
    }

    renderToString(
      <QueryProvider>
        <Probe />
      </QueryProvider>,
    );

    return {
      get currentUser() {
        return currentUserState;
      },
      get requireAuth() {
        return requireAuthFn;
      },
      get session() {
        return sessionState;
      },
      get dialog() {
        return dialogState;
      },
      rerender: () => {
        renderToString(
          <QueryProvider>
            <Probe />
          </QueryProvider>,
        );
      },
    };
  }

  it("re-exports each standalone use*.ts file cleanly via hooks/index.ts", () => {
    expect(useCurrentUser).toBe(useCurrentUserDirect);
    expect(useRequireAuth).toBe(useRequireAuthDirect);
    expect(useAuthSession).toBe(useAuthSessionDirect);
    expect(useAuthDialog).toBe(useAuthDialogDirect);
  });

  it("useCurrentUser: should return anonymous with 0 API calls when cache is empty, and standard when hydrated", () => {
    const getMeSpy = vi.spyOn(authApi, "getMe");
    const harness = mountHooks();

    expect(getMeSpy).not.toHaveBeenCalled();
    expect(harness.currentUser.user).toBeNull();
    expect(harness.currentUser.userType).toBe("anonymous");
    expect(harness.currentUser.isAuthenticated).toBe(false);

    getQueryClient().setQueryData(authQueries.me().queryKey, buildMeSuccess(userA));
    harness.rerender();

    expect(harness.currentUser.user).toEqual(userA);
    expect(harness.currentUser.userType).toBe("standard");
    expect(harness.currentUser.isAuthenticated).toBe(true);
  });

  it("Page Mode Login: should validate callbackUrl, update me cache, and router.replace to safe target via authMutations.login()", async () => {
    stubBrowserLocation("/vi/login", "?callbackUrl=%2Ffollowing%3Ftab%3Drecent");
    vi.spyOn(authActionsModule, "loginAction").mockResolvedValueOnce(buildMeSuccess(userA));

    let triggerLogin!: (vars: { email: string; password: string }) => Promise<unknown>;

    function LoginFormProbe() {
      const { handleLoginSuccess } = useAuthSession();
      const { mutateAsync } = useAppMutation({
        ...authMutations.login(),
        onSuccess: handleLoginSuccess,
      });
      triggerLogin = mutateAsync;
      return null;
    }

    renderToString(
      <QueryProvider>
        <LoginFormProbe />
      </QueryProvider>,
    );

    await triggerLogin({ email: "a@trendify.vn", password: "secretPassword" });

    expect(getQueryClient().getQueryData(authQueries.me().queryKey)?.data).toEqual(userA);
    expect(mockReplace).toHaveBeenCalledWith("/following?tab=recent", undefined);
    expect(mockRefresh).toHaveBeenCalledTimes(1);

    // Block malicious Open Redirect callbackUrl on /login
    mockReplace.mockReset();
    stubBrowserLocation("/vi/login", "?callbackUrl=https%3A%2F%2Fevil.com");
    vi.spyOn(authActionsModule, "loginAction").mockResolvedValueOnce(buildMeSuccess(userA));

    await triggerLogin({ email: "a@trendify.vn", password: "secretPassword" });
    expect(mockReplace).toHaveBeenCalledWith("/", undefined);
  });

  it("Dialog Mode Login: should keep drafts on A->A, wipe state on A->B, and execute pendingAuthAction for Anonymous", () => {
    const useDraftStore = createAppStore<{ comment: string; setComment: (v: string) => void }>(
      { name: "session-hook-draft" },
      (set) => ({
        comment: "",
        setComment: (comment) => set({ comment }),
      }),
    );

    // 1. Anonymous clicks Sidebar via useRequireAuth -> opens Modal -> Login executes callback
    const harness = mountHooks();
    const sidebarNavigate = vi.fn();
    expect(harness.requireAuth(sidebarNavigate)).toBe(false);
    expect(useSystemStore.getState().isAuthDialogOpen).toBe(true);
    expect(useSystemStore.getState().pendingAuthAction).toBe(sidebarNavigate);

    harness.rerender();
    harness.dialog.handleLoginSuccess(buildMeSuccess(userA));
    expect(useSystemStore.getState().isAuthDialogOpen).toBe(false);
    expect(useSystemStore.getState().pendingAuthAction).toBeNull();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(sidebarNavigate).toHaveBeenCalledTimes(1);

    // 2. User A expires on public route -> re-login User A preserves draft
    useDraftStore.getState().setComment("Bình luận nháp của A");
    getQueryClient().setQueryData(["feed", "private-a"], ["post-a"]);
    useSystemStore.getState().openAuthDialog();
    harness.rerender();

    harness.dialog.handleLoginSuccess(buildMeSuccess(userA));
    expect(useDraftStore.getState().comment).toBe("Bình luận nháp của A");

    // 3. User A expires -> switch to User B wipes User A's draft & private cache
    useSystemStore.getState().openAuthDialog();
    harness.rerender();
    harness.dialog.handleLoginSuccess(buildMeSuccess(userB));

    expect(useDraftStore.getState().comment).toBe("");
    expect(getQueryClient().getQueryData(["feed", "private-a"])).toBeUndefined();
    expect(getQueryClient().getQueryData(authQueries.me().queryKey)?.data).toEqual(userB);
  });

  it("Logout Mode: should stay on public route as anonymous, and redirect to /login when logging out from private route", async () => {
    vi.spyOn(authActionsModule, "logoutAction").mockResolvedValue(
      normalizeSuccess<null>(200, null),
    );

    let triggerLogout!: () => Promise<unknown>;

    function LogoutButtonProbe() {
      const { handleLogoutSuccess } = useAuthSession();
      const { mutateAsync } = useAppMutation({
        ...authMutations.logout(),
        onSuccess: handleLogoutSuccess,
      });
      triggerLogout = mutateAsync;
      return null;
    }

    // 1. Logout while on "/" (public) -> stays on "/", does NOT router.replace("/login")
    stubBrowserLocation("/vi", "");
    getQueryClient().setQueryData(authQueries.me().queryKey, buildMeSuccess(userA));
    renderToString(
      <QueryProvider>
        <LogoutButtonProbe />
      </QueryProvider>,
    );

    await triggerLogout();
    expect(getQueryClient().getQueryData(authQueries.me().queryKey)).toBeUndefined();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockRefresh).toHaveBeenCalledTimes(1);

    // 2. Logout while on "/vi/following" (private) -> router.replace("/login")
    stubBrowserLocation("/vi/following", "");
    getQueryClient().setQueryData(authQueries.me().queryKey, buildMeSuccess(userA));
    renderToString(
      <QueryProvider>
        <LogoutButtonProbe />
      </QueryProvider>,
    );

    await triggerLogout();
    expect(mockReplace).toHaveBeenCalledWith("/login", undefined);
    expect(mockRefresh).toHaveBeenCalledTimes(2);
  });

  it("Dismiss Mode: should only close dialog & drop stale callback for anonymous, and wipe + clear cookies (even offline) for standard", async () => {
    const clearCookiesSpy = vi
      .spyOn(authActionsModule, "clearSessionCookiesAction")
      .mockRejectedValueOnce(new Error("Offline"));

    const staleCallback = vi.fn();
    const harness = mountHooks();
    harness.requireAuth(staleCallback);
    harness.rerender();

    await harness.dialog.handleDismiss();
    expect(clearCookiesSpy).not.toHaveBeenCalled();
    expect(useSystemStore.getState().pendingAuthAction).toBeNull();

    // Subsequent login must NOT run dismissed staleCallback
    useSystemStore.getState().openAuthDialog();
    harness.rerender();
    harness.dialog.handleLoginSuccess(buildMeSuccess(userA));
    expect(staleCallback).not.toHaveBeenCalled();

    // Standard dismiss clears state even when offline
    useSystemStore.getState().openAuthDialog();
    harness.rerender();
    await expect(harness.dialog.handleDismiss()).resolves.toBeUndefined();
    expect(clearCookiesSpy).toHaveBeenCalledTimes(1);
    expect(getQueryClient().getQueryData(authQueries.me().queryKey)).toBeUndefined();
  });
});
