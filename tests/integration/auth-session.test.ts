import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { COOKIE_KEYS, COOKIE_MAX_AGE } from "@/constants/cookies";
import { authApi } from "@/modules/auth/services/api";
import { createHttpClient } from "@/networking/http";
import { clearTokens, getTokens, setTokens } from "@/networking/refresh";
import { serverAdapter } from "@/networking/adapters/server";
import { proxy } from "@/proxy";
import type { ICookieOptions, TCookieKey, TCookieStore } from "@/types/cookies";

const { redirectMock, getLocaleMock, cookieJar } = vi.hoisted(() => {
  const jar = new Map<string, { value: string; maxAge?: number }>();

  const store = {
    get: (name: string) => {
      const entry = jar.get(name);
      return entry ? { name, value: entry.value } : undefined;
    },
    set: (...args: unknown[]) => {
      const first = args[0];
      if (typeof first === "object" && first !== null && "name" in first && "value" in first) {
        const opts = first as { name: TCookieKey; value: string; maxAge?: number };
        jar.set(opts.name, { value: opts.value, maxAge: opts.maxAge });
      }
    },
    delete: (name: string) => {
      jar.delete(name);
    },
  } as unknown as TCookieStore;

  return {
    redirectMock: vi.fn(),
    getLocaleMock: vi.fn().mockResolvedValue("vi"),
    cookieJar: { jar, store },
  };
});

vi.mock("@/utils/navigation", () => ({
  redirect: redirectMock,
  getPathname: ({ locale, href }: { locale: string; href: { pathname: string; query?: Record<string, string> } }) => {
    const qs = href.query ? `?${new URLSearchParams(href.query).toString()}` : "";
    return `/${locale}${href.pathname}${qs}`;
  },
}));

vi.mock("next-intl/server", () => ({
  getLocale: getLocaleMock,
  getRequestConfig: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: () =>
    Promise.resolve(
      new Headers({
        "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X)",
        "x-forwarded-for": "203.0.113.42",
      }),
    ),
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

describe("Integration: Full Auth Session & Token Lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cookieJar.jar.clear();
  });

  it("luồng đầu-cuối: Login -> Gọi RSC API -> Hết hạn 2h58m tự Refresh qua Proxy -> Thu hồi phiên (401) dọn sạch Cookie tại /login?sessionExpired=true", async () => {
    // 1. BƯỚC 1: LOGIN & LƯU COOKIE (2h58p cho access_token, 30 ngày cho refresh_token)
    const mockBackendFetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            accessToken: "AT_INITIAL",
            refreshToken: "RT_INITIAL",
            user: {
              id: "usr_1",
              email: "user@trendify.vn",
              username: "trendify_user",
              fullName: "Trendify User",
            },
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", mockBackendFetch);

    const loginRes = await authApi.login({
      email: "user@trendify.vn",
      password: "secretPassword",
    });

    await setTokens(
      {
        accessToken: loginRes.data.accessToken,
        refreshToken: loginRes.data.refreshToken,
      },
      cookieJar.store,
    );

    expect(cookieJar.jar.get(COOKIE_KEYS.ACCESS_TOKEN)).toEqual({
      value: "AT_INITIAL",
      maxAge: COOKIE_MAX_AGE.ACCESS, // 10680s (2h58m)
    });
    expect(cookieJar.jar.get(COOKIE_KEYS.REFRESH_TOKEN)).toEqual({
      value: "RT_INITIAL",
      maxAge: COOKIE_MAX_AGE.REFRESH, // 2592000s (30d)
    });
    expect(await getTokens()).toEqual({
      accessToken: "AT_INITIAL",
      refreshToken: "RT_INITIAL",
    });

    // 2. BƯỚC 2: GỌI API TỪ SERVER COMPONENT TRONG 2H58P ĐẦU (Đính kèm Bearer + User-Agent + IP)
    mockBackendFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: [{ id: "post_1" }] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const rscHttp = createHttpClient({
      retryDelayMs: 10,
      adapter: serverAdapter,
      fetcher: mockBackendFetch,
    });

    const postsRes = await rscHttp.get<{ id: string }[]>("/posts");
    expect(postsRes.data).toEqual([{ id: "post_1" }]);

    const [, rscFetchInit] = mockBackendFetch.mock.calls[1];
    const rscHeaders = new Headers(rscFetchInit?.headers);
    expect(rscHeaders.get("authorization")).toBe("Bearer AT_INITIAL");
    expect(rscHeaders.get("user-agent")).toBe("Mozilla/5.0 (Macintosh; Intel Mac OS X)");
    expect(rscHeaders.get("x-forwarded-for")).toBe("203.0.113.42");
    expect(rscHeaders.get("accept-language")).toBe("vi");

    // 3. BƯỚC 3: SAU 2H58P -> MẤT ACCESS_TOKEN, CÒN REFRESH_TOKEN -> PROXY TỰ REFRESH CHO /api/v1/posts
    cookieJar.jar.delete(COOKIE_KEYS.ACCESS_TOKEN);
    expect((await getTokens(cookieJar.store)).accessToken).toBeUndefined();

    mockBackendFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            accessToken: "AT_ROTATED",
            refreshToken: "RT_ROTATED",
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const apiRequest = new NextRequest("http://localhost:3000/api/v1/posts", {
      headers: {
        cookie: `${COOKIE_KEYS.REFRESH_TOKEN}=RT_INITIAL`,
      },
    });

    const apiProxyResponse = await proxy(apiRequest);
    expect(apiProxyResponse.status).toBe(200);
    expect(apiProxyResponse.cookies.get(COOKIE_KEYS.ACCESS_TOKEN)?.value).toBe("AT_ROTATED");
    expect(apiProxyResponse.cookies.get(COOKIE_KEYS.REFRESH_TOKEN)?.value).toBe("RT_ROTATED");

    // Cập nhật lại jar của trình duyệt sau khi nhận Set-Cookie từ Proxy
    await setTokens(
      { accessToken: "AT_ROTATED", refreshToken: "RT_ROTATED" },
      cookieJar.store,
    );

    // 4. BƯỚC 4: ADMIN THU HỒI PHIÊN GIỮA CHỪNG (401 SESSION_REVOKED KHI AT_ROTATED VẪN CÒN HẠN)
    mockBackendFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: { code: "UNAUTHORIZED", message: "Session revoked by admin" },
        }),
        { status: 401, headers: { "content-type": "application/json" } },
      ),
    );

    await expect(rscHttp.get("/posts")).rejects.toMatchObject({ status: 401 });

    // serverAdapter chuyển hướng về /login?sessionExpired=true
    expect(redirectMock).toHaveBeenCalledWith({
      href: {
        pathname: "/login",
        query: { sessionExpired: "true" },
      },
      locale: "vi",
    });

    // 5. BƯỚC 5: TRÌNH DUYỆT VÀO /vi/login?sessionExpired=true (VẪN CÒN COOKIE CŨ) -> PROXY XÓA SẠCH COOKIE, KHÔNG REDIRECT NGƯỢC
    const loginExpiredRequest = new NextRequest(
      "http://localhost:3000/vi/login?sessionExpired=true",
      {
        headers: {
          cookie: `${COOKIE_KEYS.ACCESS_TOKEN}=AT_ROTATED; ${COOKIE_KEYS.REFRESH_TOKEN}=RT_ROTATED`,
        },
      },
    );

    const loginResponse = await proxy(loginExpiredRequest);
    expect(loginResponse.status).toBe(200);
    expect(loginResponse.headers.get("location")).toBeNull();
    expect(loginResponse.cookies.get(COOKIE_KEYS.ACCESS_TOKEN)?.value).toBe("");
    expect(loginResponse.cookies.get(COOKIE_KEYS.REFRESH_TOKEN)?.value).toBe("");

    await clearTokens(cookieJar.store);
    expect(await getTokens(cookieJar.store)).toEqual({
      accessToken: undefined,
      refreshToken: undefined,
    });

    vi.unstubAllGlobals();
  });
});
