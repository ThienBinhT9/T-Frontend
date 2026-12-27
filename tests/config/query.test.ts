import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dehydrate } from "@tanstack/react-query";
import { getQueryClient, makeQueryClient, resetBrowserQueryClient } from "@/config/query";
import { QUERY_CACHE_CONFIG } from "@/constants/query-client";
import { appToast } from "@/components/common";
import { API_ERROR_CODE, AppApiError } from "@/networking";

describe("Config / QueryClient", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {});
  });

  afterEach(() => {
    resetBrowserQueryClient();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("should configure defaultOptions matching QUERY_CACHE_CONFIG and disable double retries", () => {
    const client = makeQueryClient();
    const defaults = client.getDefaultOptions();

    expect(defaults.queries?.staleTime).toBe(QUERY_CACHE_CONFIG.STALE_TIME_MS);
    expect(defaults.queries?.gcTime).toBe(QUERY_CACHE_CONFIG.GC_TIME_MS);
    expect(defaults.queries?.retry).toBe(false);
    expect(defaults.queries?.refetchOnWindowFocus).toBe(false);
    expect(defaults.mutations?.retry).toBe(false);
  });

  it("should dehydrate both resolved ('success') and streaming ('pending') queries", async () => {
    const client = makeQueryClient();

    client.setQueryData(["resolved-key"], { ok: true });

    let resolvePending!: (val: string) => void;
    const pendingPromise = new Promise<string>((resolve) => {
      resolvePending = resolve;
    });

    void client.prefetchQuery({
      queryKey: ["pending-key"],
      queryFn: () => pendingPromise,
    });

    const dehydrated = dehydrate(client);
    const keys = dehydrated.queries.map((q) => q.queryKey[0]);

    expect(keys).toContain("resolved-key");
    expect(keys).toContain("pending-key");

    resolvePending("done");
  });

  it("should return the same singleton QueryClient on browser and reset cleanly", () => {
    const first = getQueryClient();
    const second = getQueryClient();

    expect(first).toBe(second);

    first.setQueryData(["session-user"], { id: "u1" });
    expect(second.getQueryData(["session-user"])).toEqual({ id: "u1" });

    resetBrowserQueryClient();

    const third = getQueryClient();
    expect(third).not.toBe(first);
    expect(third.getQueryData(["session-user"])).toBeUndefined();
  });

  describe("Smart Global Error Toast (QueryCache & MutationCache)", () => {
    it("should NOT trigger toast on initial Query failure when cache has no prior data", async () => {
      const apiErrorSpy = vi.spyOn(appToast, "apiError").mockImplementation(() => "id");
      const client = makeQueryClient();

      await expect(
        client.fetchQuery({
          queryKey: ["initial-load-fail"],
          queryFn: async () => {
            throw new AppApiError({
              message: "Lỗi tải danh sách bài viết",
              status: 500,
              code: API_ERROR_CODE.SERVER_ERROR,
            });
          },
        }),
      ).rejects.toThrow("Lỗi tải danh sách bài viết");

      expect(apiErrorSpy).not.toHaveBeenCalled();
    });

    it("should trigger toast on Background Refetch Query failure when stale data exists in cache", async () => {
      const apiErrorSpy = vi.spyOn(appToast, "apiError").mockImplementation(() => "id");
      const client = makeQueryClient();

      client.setQueryData(["feed-items"], [{ id: 1 }]);

      await expect(
        client.fetchQuery({
          queryKey: ["feed-items"],
          staleTime: 0,
          queryFn: async () => {
            throw new AppApiError({
              message: "Không thể làm mới bảng tin",
              status: 503,
              code: API_ERROR_CODE.SERVER_ERROR,
            });
          },
        }),
      ).rejects.toThrow("Không thể làm mới bảng tin");

      expect(apiErrorSpy).toHaveBeenCalledTimes(1);
    });

    it("should trigger toast on initial Query failure when meta.showErrorToast is true", async () => {
      const apiErrorSpy = vi.spyOn(appToast, "apiError").mockImplementation(() => "id");
      const client = makeQueryClient();

      await expect(
        client.fetchQuery({
          queryKey: ["forced-toast-query"],
          meta: { showErrorToast: true },
          queryFn: async () => {
            throw new AppApiError({
              message: "Không thể tải chi tiết đơn hàng",
              status: 500,
              code: API_ERROR_CODE.SERVER_ERROR,
            });
          },
        }),
      ).rejects.toThrow();

      expect(apiErrorSpy).toHaveBeenCalledTimes(1);
    });

    it("should trigger toast by default on Mutation error, and skip when 401 or skipGlobalError is set", async () => {
      const apiErrorSpy = vi.spyOn(appToast, "apiError").mockImplementation(() => "id");
      const client = makeQueryClient();

      // 1. Default mutation error -> triggers toast
      const defaultMutation = client.getMutationCache().build(client, {
        mutationFn: async () => {
          throw new AppApiError({
            message: "Không thể đặt hàng",
            status: 400,
            code: API_ERROR_CODE.VALIDATION_ERROR,
          });
        },
      });
      await expect(defaultMutation.execute(undefined)).rejects.toThrow();
      expect(apiErrorSpy).toHaveBeenCalledTimes(1);

      // 2. Mutation with meta.skipGlobalError -> skips toast
      const skippedMutation = client.getMutationCache().build(client, {
        meta: { skipGlobalError: true },
        mutationFn: async () => {
          throw new AppApiError({
            message: "Lỗi form xử lý riêng",
            status: 422,
            code: API_ERROR_CODE.VALIDATION_ERROR,
          });
        },
      });
      await expect(skippedMutation.execute(undefined)).rejects.toThrow();
      expect(apiErrorSpy).toHaveBeenCalledTimes(1);

      // 3. Mutation with 401 UNAUTHORIZED -> skips toast
      const unauthorizedMutation = client.getMutationCache().build(client, {
        mutationFn: async () => {
          throw new AppApiError({
            message: "Phiên đăng nhập hết hạn",
            status: 401,
            code: API_ERROR_CODE.UNAUTHORIZED,
          });
        },
      });
      await expect(unauthorizedMutation.execute(undefined)).rejects.toThrow();
      expect(apiErrorSpy).toHaveBeenCalledTimes(1);
    });
  });
});
