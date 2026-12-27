import { describe, expect, it, vi } from "vitest";
import { API_ERROR_CODE, NETWORK_HEADERS } from "@/networking/constants";
import { buildRequestUrl, createHttpClient } from "@/networking/http";
import type { IHttpAdapter } from "@/networking/types";

function createTestAdapter(overrides?: Partial<IHttpAdapter>): IHttpAdapter {
  return {
    baseUrl: "https://api.trendify.vn",
    async buildHeaders(headers: Headers, customHeaders?: HeadersInit) {
      headers.set(NETWORK_HEADERS.ACCEPT_LANGUAGE, "vi");
      if (customHeaders) {
        new Headers(customHeaders).forEach((value, key) => headers.set(key, value));
      }
    },
    onUnauthorized(error) {
      throw error;
    },
    ...overrides,
  };
}

describe("Networking / HTTP Client Core", () => {
  it("should serialize query params and omit undefined/null values", () => {
    const url = buildRequestUrl("https://api.trendify.vn/", "/feed", {
      page: 1,
      limit: 20,
      tag: ["tech", "fashion"],
      empty: undefined,
      nil: null,
    });

    expect(url).toBe("https://api.trendify.vn/feed?page=1&limit=20&tag=tech&tag=fashion");
  });

  it("should serialize plain object body to JSON and set content-type header", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { created: true } }), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );

    const client = createHttpClient({
      fetcher: mockFetch,
      retryDelayMs: 5,
      adapter: createTestAdapter(),
    });

    await client.post("/posts", { body: { title: "Hello" } });

    const [, init] = mockFetch.mock.calls[0];
    const sentHeaders = new Headers(init?.headers);
    expect(init?.body).toBe(JSON.stringify({ title: "Hello" }));
    expect(sentHeaders.get(NETWORK_HEADERS.CONTENT_TYPE)).toBe("application/json");
  });

  it("should attach x-request-id, run adapter.buildHeaders, and return normalized IApiSuccess", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "OK",
          data: { id: "post-1" },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const client = createHttpClient({
      fetcher: mockFetch,
      retryDelayMs: 5,
      adapter: createTestAdapter(),
    });

    const result = await client.get<{ id: string }>("/posts/1");

    expect(result).toEqual({
      status: 200,
      message: "OK",
      data: { id: "post-1" },
      meta: null,
    });

    const [, init] = mockFetch.mock.calls[0];
    const sentHeaders = new Headers(init?.headers);
    expect(sentHeaders.get(NETWORK_HEADERS.REQUEST_ID)).toBeTruthy();
    expect(sentHeaders.get(NETWORK_HEADERS.ACCEPT_LANGUAGE)).toBe("vi");
  });

  it("should retry idempotent GET request on HTTP 503 and succeed", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { ok: true } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    const client = createHttpClient({
      fetcher: mockFetch,
      retryDelayMs: 5,
      adapter: createTestAdapter(),
    });

    const res = await client.get<{ ok: boolean }>("/health");
    expect(res.data).toEqual({ ok: true });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("should delegate 401 responses to adapter.onUnauthorized without retrying", async () => {
    const onUnauthorized = vi.fn<IHttpAdapter["onUnauthorized"]>((error) => {
      throw error;
    });
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "Unauthorized" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      }),
    );

    const client = createHttpClient({
      fetcher: mockFetch,
      retryDelayMs: 5,
      adapter: createTestAdapter({ onUnauthorized }),
    });

    await expect(client.get("/feed", { expiredAction: "dialog" })).rejects.toMatchObject({
      status: 401,
      code: API_ERROR_CODE.UNAUTHORIZED,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(onUnauthorized.mock.calls[0][1]).toMatchObject({ expiredAction: "dialog" });
  });
});
