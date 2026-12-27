import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { COOKIE_KEYS } from "@/constants/cookies";
import { normalizeError } from "@/networking/response";

const { refreshSessionMock } = vi.hoisted(() => ({
  refreshSessionMock: vi.fn(),
}));

vi.mock("@/networking/refresh", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/networking/refresh")>();
  return {
    ...actual,
    refreshSession: refreshSessionMock,
  };
});

import { proxy } from "@/proxy";

describe("Proxy Access Guard & Session Refresh", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("chưa đăng nhập truy cập route private (/following) -> redirect sang /login kèm callbackUrl", async () => {
    const request = new NextRequest("http://localhost:3000/vi/following");
    const response = await proxy(request);

    expect(response.status).toBe(307);
    const location = response.headers.get("location");
    expect(location).toContain("/vi/login");
    expect(location).toContain("callbackUrl=%2Ffollowing");
  });

  it("đã đăng nhập cố truy cập route guest (/login) -> redirect về trang chủ", async () => {
    const request = new NextRequest("http://localhost:3000/vi/login", {
      headers: {
        cookie: `${COOKIE_KEYS.ACCESS_TOKEN}=mock-token`,
      },
    });
    const response = await proxy(request);

    expect(response.status).toBe(307);
    const location = response.headers.get("location");
    expect(location).toBe("http://localhost:3000/vi/");
  });

  it("truy cập /login?sessionExpired=true khi còn cookie -> xóa sạch 2 cookie và KHÔNG redirect ngược về trang chủ", async () => {
    const request = new NextRequest("http://localhost:3000/vi/login?sessionExpired=true", {
      headers: {
        cookie: `${COOKIE_KEYS.ACCESS_TOKEN}=revoked-acc; ${COOKIE_KEYS.REFRESH_TOKEN}=revoked-ref`,
      },
    });

    const response = await proxy(request);

    expect(response.status).toBe(200);
    expect(refreshSessionMock).not.toHaveBeenCalled();
    expect(response.cookies.get(COOKIE_KEYS.ACCESS_TOKEN)?.value).toBe("");
    expect(response.cookies.get(COOKIE_KEYS.REFRESH_TOKEN)?.value).toBe("");
  });

  it("mất access_token nhưng còn refresh_token khi mở trang -> gọi refreshSession và gắn Set-Cookie mới", async () => {
    refreshSessionMock.mockResolvedValue({
      accessToken: "fresh-acc",
      refreshToken: "fresh-ref",
    });

    const request = new NextRequest("http://localhost:3000/vi/following", {
      headers: {
        cookie: `${COOKIE_KEYS.REFRESH_TOKEN}=valid-ref`,
      },
    });

    const response = await proxy(request);

    expect(refreshSessionMock).toHaveBeenCalledWith("valid-ref");
    expect(response.status).toBe(200);
    expect(response.cookies.get(COOKIE_KEYS.ACCESS_TOKEN)?.value).toBe("fresh-acc");
    expect(response.cookies.get(COOKIE_KEYS.REFRESH_TOKEN)?.value).toBe("fresh-ref");
  });

  it("bỏ qua refreshSession đối với request prefetch (<Link>)", async () => {
    const request = new NextRequest("http://localhost:3000/vi/explore", {
      headers: {
        cookie: `${COOKIE_KEYS.REFRESH_TOKEN}=valid-ref`,
        purpose: "prefetch",
      },
    });

    await proxy(request);

    expect(refreshSessionMock).not.toHaveBeenCalled();
  });

  it("refreshSession trả lỗi 401 khi vào trang private -> xóa 2 cookie và redirect về /login", async () => {
    refreshSessionMock.mockRejectedValue(normalizeError({ status: 401 }));

    const request = new NextRequest("http://localhost:3000/vi/following", {
      headers: {
        cookie: `${COOKIE_KEYS.REFRESH_TOKEN}=expired-ref`,
      },
    });

    const response = await proxy(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/vi/login");
    expect(response.cookies.get(COOKIE_KEYS.ACCESS_TOKEN)?.value).toBe("");
    expect(response.cookies.get(COOKIE_KEYS.REFRESH_TOKEN)?.value).toBe("");
  });

  it("request /api/v1/* khi mất access_token -> refreshSession thành công sẽ gắn cookie mới vào cả request và response", async () => {
    refreshSessionMock.mockResolvedValue({
      accessToken: "api-fresh-acc",
      refreshToken: "api-fresh-ref",
    });

    const request = new NextRequest("http://localhost:3000/api/v1/posts", {
      headers: {
        cookie: `${COOKIE_KEYS.REFRESH_TOKEN}=valid-ref`,
      },
    });

    const response = await proxy(request);

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-request-cookie")).toContain(
      "access_token=api-fresh-acc",
    );
    expect(response.cookies.get(COOKIE_KEYS.ACCESS_TOKEN)?.value).toBe("api-fresh-acc");
  });

  it("request /api/v1/* khi refreshSession bị 401 -> trả 401 JSON và xóa 2 cookie", async () => {
    refreshSessionMock.mockRejectedValue(normalizeError({ status: 401 }));

    const request = new NextRequest("http://localhost:3000/api/v1/posts", {
      headers: {
        cookie: `${COOKIE_KEYS.REFRESH_TOKEN}=expired-ref`,
      },
    });

    const response = await proxy(request);

    expect(response.status).toBe(401);
    expect(response.cookies.get(COOKIE_KEYS.ACCESS_TOKEN)?.value).toBe("");
    expect(response.cookies.get(COOKIE_KEYS.REFRESH_TOKEN)?.value).toBe("");
  });
});
