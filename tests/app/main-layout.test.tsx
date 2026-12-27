import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import MainLayout from "@/app/[locale]/(main)/layout";
import { makeQueryClient, resetBrowserQueryClient } from "@/config/query";
import type { IUser } from "@/modules/auth";
import { useCurrentUser } from "@/modules/auth/hooks";
import { authApi } from "@/modules/auth/services/api";
import { AUTH_QUERY_KEYS } from "@/modules/auth/services/query";
import * as refreshModule from "@/networking/refresh";
import { normalizeError, normalizeSuccess } from "@/networking/response";
import { QueryProvider } from "@/providers";

const { currentServerQueryClient } = vi.hoisted(() => ({
  currentServerQueryClient: {
    instance: undefined as ReturnType<typeof makeQueryClient> | undefined,
  },
}));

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

describe("App / MainLayout Conditional Server Prefetch", () => {
  const mockUser: IUser = {
    id: "usr_42",
    email: "member@trendify.vn",
    username: "trendify_member",
    fullName: "Trendify Member",
  };

  beforeEach(() => {
    currentServerQueryClient.instance = makeQueryClient();
  });

  afterEach(() => {
    currentServerQueryClient.instance = undefined;
    resetBrowserQueryClient();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("should make 0 getMe calls when no accessToken exists and render as anonymous", async () => {
    vi.spyOn(refreshModule, "getTokens").mockResolvedValueOnce({
      accessToken: undefined,
      refreshToken: undefined,
    });
    const getMeSpy = vi.spyOn(authApi, "getMe");

    function Probe() {
      const { user, userType } = useCurrentUser();
      return <span>{user ? user.username : userType}</span>;
    }

    const layoutElement = await MainLayout({ children: <Probe /> });
    const html = renderToString(<QueryProvider>{layoutElement}</QueryProvider>);

    expect(getMeSpy).not.toHaveBeenCalled();
    expect(currentServerQueryClient.instance?.getQueryData(AUTH_QUERY_KEYS.me)).toBeUndefined();
    expect(html).toContain("anonymous");
  });

  it("should prefetch authQueries.me() and hydrate user into children when accessToken exists", async () => {
    vi.spyOn(refreshModule, "getTokens").mockResolvedValueOnce({
      accessToken: "valid_access_token",
      refreshToken: "valid_refresh_token",
    });
    const expected = normalizeSuccess<IUser>(200, { data: mockUser });
    const getMeSpy = vi.spyOn(authApi, "getMe").mockResolvedValueOnce(expected);

    function Probe() {
      const { user, userType } = useCurrentUser();
      return <span>{`${userType}:${user?.username ?? "none"}`}</span>;
    }

    await MainLayout({ children: <Probe /> });
    const dehydratedState = dehydrate(currentServerQueryClient.instance!);

    vi.stubGlobal("window", {});
    const html = renderToString(
      <QueryProvider>
        <HydrationBoundary state={dehydratedState}>
          <Probe />
        </HydrationBoundary>
      </QueryProvider>,
    );

    expect(getMeSpy).toHaveBeenCalledTimes(1);
    expect(currentServerQueryClient.instance?.getQueryData(AUTH_QUERY_KEYS.me)).toEqual(expected);
    expect(html).toContain("standard:trendify_member");
  });

  it("should swallow 401 during SSR prefetch without crashing and degrade to anonymous on client", async () => {
    vi.spyOn(refreshModule, "getTokens").mockResolvedValueOnce({
      accessToken: "revoked_access_token",
      refreshToken: "revoked_refresh_token",
    });
    const getMeSpy = vi
      .spyOn(authApi, "getMe")
      .mockRejectedValueOnce(normalizeError({ status: 401 }));

    function Probe() {
      const { userType, isError } = useCurrentUser();
      return <span>{`${userType}:err=${String(isError)}`}</span>;
    }

    await MainLayout({ children: <Probe /> });
    const dehydratedState = dehydrate(currentServerQueryClient.instance!);

    vi.stubGlobal("window", {});
    const html = renderToString(
      <QueryProvider>
        <HydrationBoundary state={dehydratedState}>
          <Probe />
        </HydrationBoundary>
      </QueryProvider>,
    );

    expect(getMeSpy).toHaveBeenCalledTimes(1);
    expect(html).toContain("anonymous:err=false");
  });
});
