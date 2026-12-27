import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dehydrate, HydrationBoundary, queryOptions } from "@tanstack/react-query";
import { getQueryClient, makeQueryClient, resetBrowserQueryClient } from "@/config/query";
import { useAppQuery } from "@/hooks/useAppQuery";
import { AUTH_QUERY_KEYS } from "@/modules/auth/services/query";
import { handleSessionExpired, normalizeSuccess } from "@/networking";
import { resetSessionExpirationGuard } from "@/networking/adapters/browser";
import { QueryProvider } from "@/providers";

interface ITestUser {
  id: string;
  username: string;
}

describe("Integration / React Query Hydration & Session Expiry Lifecycle", () => {
  const assignMock = vi.fn();

  beforeEach(() => {
    assignMock.mockReset();
    vi.stubGlobal("window", {
      location: {
        pathname: "/vi/following",
        search: "",
        assign: assignMock,
      },
    });
  });

  afterEach(() => {
    resetSessionExpirationGuard();
    resetBrowserQueryClient();
    vi.unstubAllGlobals();
  });

  it("should prefetch on Server, hydrate into useAppQuery on Client with 0 duplicate calls, and wipe cache on 401 expiry", async () => {
    const serverPayload = normalizeSuccess<ITestUser>(200, {
      data: { id: "u_99", username: "trendify_senior" },
    });
    const serverFetcher = vi.fn().mockResolvedValue(serverPayload);
    const clientFetcher = vi.fn().mockResolvedValue(
      normalizeSuccess<ITestUser>(200, {
        data: { id: "u_99", username: "should_not_be_called" },
      }),
    );

    const meQueryKey = [...AUTH_QUERY_KEYS.all, "me"] as const;

    const serverQueryOptions = queryOptions({
      queryKey: meQueryKey,
      queryFn: serverFetcher,
    });

    // 1. Server Component Prefetch
    const serverQueryClient = makeQueryClient();
    await serverQueryClient.prefetchQuery(serverQueryOptions);
    const dehydratedState = dehydrate(serverQueryClient);

    expect(serverFetcher).toHaveBeenCalledTimes(1);

    // 2. Client Component Render using useAppQuery + HydrationBoundary
    function UserBadge() {
      const { data } = useAppQuery<ITestUser, string>({
        queryKey: meQueryKey,
        queryFn: clientFetcher,
        select: (res) => res.data.username,
      });

      return <span data-testid="user-badge">{data ?? "guest"}</span>;
    }

    const html = renderToString(
      <QueryProvider>
        <HydrationBoundary state={dehydratedState}>
          <UserBadge />
        </HydrationBoundary>
      </QueryProvider>,
    );

    // Dữ liệu hiển thị tức thì từ cache đã hydrate, không gọi lại API trên Client (nhờ staleTime 60s)
    expect(html).toContain("trendify_senior");
    expect(clientFetcher).not.toHaveBeenCalled();

    // 3. Khi gặp lỗi 401 hết hạn phiên trên trang private -> handleSessionExpired xóa sạch dữ liệu nhạy cảm & redirect
    const browserClient = getQueryClient();
    expect(browserClient.getQueryData(meQueryKey)).toEqual(serverPayload);

    handleSessionExpired();

    expect(browserClient.getQueryData(meQueryKey)).toBeUndefined();
    expect(assignMock).toHaveBeenCalledWith(
      "/vi/login?callbackUrl=%2Ffollowing&sessionExpired=true",
    );
  });
});