import { describe, expect, it, vi } from "vitest";
import { COOKIE_KEYS, COOKIE_MAX_AGE, COOKIE_OPTIONS } from "@/constants/cookies";
import { API_ERROR_CODE } from "@/networking/constants";
import { clearTokens, getTokens, refreshSession, setTokens } from "@/networking/refresh";
import { AppApiError, isUnauthorizedError } from "@/networking/response";
import type { TCookieStore, TCookieKey } from "@/types/cookies";

function createMockCookieStore(initial: Partial<Record<TCookieKey, string>> = {}) {
  const map = new Map<string, string>(Object.entries(initial) as [string, string][]);
  const setSpy = vi.fn((...args: unknown[]) => {
    const first = args[0];
    if (typeof first === "object" && first !== null && "name" in first && "value" in first) {
      map.set(String(first.name), String(first.value));
    } else if (typeof first === "string" && typeof args[1] === "string") {
      map.set(first, args[1]);
    }
  });
  const deleteSpy = vi.fn((name: string) => {
    map.delete(name);
  });

  const store = {
    get: (name: string) => (map.has(name) ? { name, value: map.get(name)! } : undefined),
    set: setSpy,
    delete: deleteSpy,
  } as unknown as TCookieStore;

  return { store, setSpy, deleteSpy };
}

describe("Networking / Token Cookies & Refresh Session", () => {
  it("should get, set, and clear auth cookies properly", async () => {
    const { store, setSpy, deleteSpy } = createMockCookieStore();

    await setTokens({ accessToken: "acc-1", refreshToken: "ref-1" }, store);

    expect(setSpy).toHaveBeenCalledWith({
      name: COOKIE_KEYS.ACCESS_TOKEN,
      value: "acc-1",
      ...COOKIE_OPTIONS,
      maxAge: COOKIE_MAX_AGE.ACCESS,
    });
    expect(setSpy).toHaveBeenCalledWith({
      name: COOKIE_KEYS.REFRESH_TOKEN,
      value: "ref-1",
      ...COOKIE_OPTIONS,
      maxAge: COOKIE_MAX_AGE.REFRESH,
    });

    expect(await getTokens(store)).toEqual({
      accessToken: "acc-1",
      refreshToken: "ref-1",
    });

    await clearTokens(store);
    expect(deleteSpy).toHaveBeenCalledWith(COOKIE_KEYS.ACCESS_TOKEN);
    expect(deleteSpy).toHaveBeenCalledWith(COOKIE_KEYS.REFRESH_TOKEN);
  });

  it("should return rotated ITokens and send x-request-id when BE responds 200", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: { accessToken: "new-acc", refreshToken: "new-ref" },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const tokens = await refreshSession("valid-refresh", mockFetch);

    expect(tokens).toEqual({ accessToken: "new-acc", refreshToken: "new-ref" });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [, init] = mockFetch.mock.calls[0];
    const sentHeaders = new Headers(init?.headers);
    expect(sentHeaders.get("content-type")).toBe("application/json");
    expect(sentHeaders.get("x-request-id")).toBeTruthy();
  });

  it("should throw unauthorized AppApiError when BE responds 401", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "Refresh expired" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      }),
    );

    try {
      await refreshSession("expired-refresh", mockFetch);
      expect.unreachable("Should have thrown AppApiError");
    } catch (error) {
      expect(error).toBeInstanceOf(AppApiError);
      expect(isUnauthorizedError(error)).toBe(true);
    }
  });

  it("should throw non-unauthorized AppApiError when BE returns invalid token payload or 5xx", async () => {
    const fetchMissingTokens = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: {} }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(
      refreshSession("missing-tokens-refresh", fetchMissingTokens),
    ).rejects.toMatchObject({
      status: 500,
      code: API_ERROR_CODE.SERVER_ERROR,
    });
  });

  it("should deduplicate 5 concurrent refreshSession calls with the same refreshToken into 1 BE request", async () => {
    let resolveFetch!: (value: Response) => void;
    const mockFetch = vi.fn().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const calls = Array.from({ length: 5 }, () => refreshSession("shared-token", mockFetch));

    expect(mockFetch).toHaveBeenCalledTimes(1);

    resolveFetch(
      new Response(
        JSON.stringify({
          data: { accessToken: "dedup-acc", refreshToken: "dedup-ref" },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const results = await Promise.all(calls);
    expect(results).toHaveLength(5);
    results.forEach((res) => {
      expect(res).toEqual({ accessToken: "dedup-acc", refreshToken: "dedup-ref" });
    });
  });
});
