import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROUTER_REDIRECTS } from "@/config/routes";
import { COOKIE_KEYS } from "@/constants/cookies";
import { NETWORK_HEADERS } from "@/networking/constants";
import { normalizeError } from "@/networking/response";

const {
  getTokensMock,
  clearTokensMock,
  getServerCookieMock,
  redirectMock,
  getLocaleMock,
  getNextHeadersMock,
} = vi.hoisted(() => ({
  getTokensMock: vi.fn(),
  clearTokensMock: vi.fn(),
  getServerCookieMock: vi.fn(),
  redirectMock: vi.fn(),
  getLocaleMock: vi.fn(),
  getNextHeadersMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: getNextHeadersMock,
}));

vi.mock("@/networking/refresh", () => ({
  getTokens: getTokensMock,
  clearTokens: clearTokensMock,
}));

vi.mock("@/utils/cookies", () => ({
  getServerCookie: getServerCookieMock,
}));

vi.mock("@/utils/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("next-intl/server", () => ({
  getLocale: getLocaleMock,
  getRequestConfig: vi.fn(),
}));

import { serverAdapter } from "@/networking/adapters/server";

describe("Networking / Server Adapter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getLocaleMock.mockResolvedValue("en");
    getNextHeadersMock.mockResolvedValue(new Headers());
    getServerCookieMock.mockResolvedValue(undefined);
  });

  it("should attach Authorization: Bearer <accessToken> and NOT x-guest-id when Standard User token exists", async () => {
    getTokensMock.mockResolvedValue({
      accessToken: "srv-access-token",
      refreshToken: "srv-refresh-token",
    });
    getServerCookieMock.mockResolvedValue("guest_should_be_ignored");

    const headers = new Headers();
    await serverAdapter.buildHeaders(headers, { "x-custom": "1" });

    expect(headers.get(NETWORK_HEADERS.AUTHORIZATION)).toBe("Bearer srv-access-token");
    expect(headers.has(NETWORK_HEADERS.GUEST_ID)).toBe(false);
    expect(getServerCookieMock).not.toHaveBeenCalled();
    expect(headers.get(NETWORK_HEADERS.ACCEPT_LANGUAGE)).toBe("en");
    expect(headers.get("x-custom")).toBe("1");
  });

  it("should forward x-guest-id header when no accessToken is present (Anonymous User)", async () => {
    getTokensMock.mockResolvedValue({
      accessToken: undefined,
      refreshToken: undefined,
    });
    getServerCookieMock.mockResolvedValue("guest_uuid_123");

    const headers = new Headers();
    await serverAdapter.buildHeaders(headers);

    expect(headers.has(NETWORK_HEADERS.AUTHORIZATION)).toBe(false);
    expect(getServerCookieMock).toHaveBeenCalledWith(COOKIE_KEYS.GUEST_ID);
    expect(headers.get(NETWORK_HEADERS.GUEST_ID)).toBe("guest_uuid_123");
  });

  it("should omit both Authorization and x-guest-id when neither cookie exists", async () => {
    getTokensMock.mockResolvedValue({
      accessToken: undefined,
      refreshToken: undefined,
    });
    getServerCookieMock.mockResolvedValue(undefined);

    const headers = new Headers();
    await serverAdapter.buildHeaders(headers);

    expect(headers.has(NETWORK_HEADERS.AUTHORIZATION)).toBe(false);
    expect(headers.has(NETWORK_HEADERS.GUEST_ID)).toBe(false);
  });

  it("should clear tokens and redirect via @/utils/navigation with active locale on 401", async () => {
    const error = normalizeError({ status: 401 });

    await expect(serverAdapter.onUnauthorized(error, {})).rejects.toBe(error);

    expect(clearTokensMock).toHaveBeenCalledTimes(1);
    expect(redirectMock).toHaveBeenCalledWith({
      href: {
        pathname: ROUTER_REDIRECTS.unauthenticated,
        query: {
          sessionExpired: "true",
        },
      },
      locale: "en",
    });
  });
});
