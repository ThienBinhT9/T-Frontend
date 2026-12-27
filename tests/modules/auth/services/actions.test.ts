import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COOKIE_KEYS } from "@/constants/cookies";
import type { IAuthResponse, IUser } from "@/modules/auth";
import {
  clearSessionCookiesAction,
  loginAction,
  logoutAction,
  registerAction,
} from "@/modules/auth/services/actions";
import { authApi } from "@/modules/auth/services/api";
import { API_ERROR_CODE } from "@/networking/constants";
import { normalizeError, normalizeSuccess } from "@/networking/response";
import type { ICookieOptions, TCookieKey, TCookieStore } from "@/types/cookies";

const { cookieJar } = vi.hoisted(() => {
  const jar = new Map<string, string>();

  const store = {
    get: (name: string) => {
      const value = jar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
    set: (...args: unknown[]) => {
      const first = args[0];
      if (typeof first === "object" && first !== null && "name" in first && "value" in first) {
        const opts = first as { name: TCookieKey; value: string };
        jar.set(opts.name, opts.value);
      }
    },
    delete: (name: string) => {
      jar.delete(name);
    },
  } as unknown as TCookieStore;

  return { cookieJar: { jar, store } };
});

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

describe("Auth Module / Services / Server Actions", () => {
  const mockUser: IUser = {
    id: "usr_1",
    email: "user@trendify.vn",
    username: "trendify_user",
    fullName: "Trendify User",
  };

  beforeEach(() => {
    cookieJar.jar.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loginAction: should validate Zod input on Server before calling Backend API", async () => {
    const loginSpy = vi.spyOn(authApi, "login");

    const result = await loginAction({
      email: "invalid-email",
      password: "123",
    });

    expect(loginSpy).not.toHaveBeenCalled();
    expect("code" in result).toBe(true);
    if ("code" in result) {
      expect(result.code).toBe(API_ERROR_CODE.VALIDATION_ERROR);
      expect(result.fieldErrors?.email).toBeDefined();
      expect(result.fieldErrors?.password).toBeDefined();
    }
  });

  it("loginAction: should set HttpOnly JWT cookies and strip raw tokens from returned IApiSuccess<IUser>", async () => {
    vi.spyOn(authApi, "login").mockResolvedValueOnce(
      normalizeSuccess<IAuthResponse>(200, {
        data: {
          accessToken: "secret_at_123",
          refreshToken: "secret_rt_123",
          user: mockUser,
        },
      }),
    );

    const result = await loginAction({
      email: "user@trendify.vn",
      password: "secretPassword",
    });

    expect(cookieJar.jar.get(COOKIE_KEYS.ACCESS_TOKEN)).toBe("secret_at_123");
    expect(cookieJar.jar.get(COOKIE_KEYS.REFRESH_TOKEN)).toBe("secret_rt_123");

    expect("code" in result).toBe(false);
    if (!("code" in result)) {
      expect(result.data).toEqual(mockUser);
      expect(JSON.stringify(result)).not.toContain("secret_at_123");
      expect(JSON.stringify(result)).not.toContain("secret_rt_123");
    }
  });

  it("registerAction: should block reserved usernames at Server boundary and set cookies + strip tokens on valid input", async () => {
    const registerSpy = vi.spyOn(authApi, "register");

    const blocked = await registerAction({
      email: "user@trendify.vn",
      username: "admin",
      fullName: "Admin Impersonator",
      password: "secretPassword",
    });
    expect(registerSpy).not.toHaveBeenCalled();
    expect("code" in blocked).toBe(true);

    registerSpy.mockResolvedValueOnce(
      normalizeSuccess<IAuthResponse>(201, {
        data: {
          accessToken: "reg_at_456",
          refreshToken: "reg_rt_456",
          user: mockUser,
        },
      }),
    );

    const ok = await registerAction({
      email: "user@trendify.vn",
      username: "trendify_user",
      fullName: "Trendify User",
      password: "secretPassword",
    });

    expect(cookieJar.jar.get(COOKIE_KEYS.ACCESS_TOKEN)).toBe("reg_at_456");
    expect(cookieJar.jar.get(COOKIE_KEYS.REFRESH_TOKEN)).toBe("reg_rt_456");
    expect("code" in ok).toBe(false);
    if (!("code" in ok)) {
      expect(ok.data).toEqual(mockUser);
      expect(JSON.stringify(ok)).not.toContain("reg_at_456");
    }
  });

  it("logoutAction: should revoke refreshToken on BE, clear JWT cookies even when BE fails, and preserve guest_id", async () => {
    cookieJar.jar.set(COOKIE_KEYS.ACCESS_TOKEN, "active_at");
    cookieJar.jar.set(COOKIE_KEYS.REFRESH_TOKEN, "active_rt");
    cookieJar.jar.set(COOKIE_KEYS.GUEST_ID, "guest_365d_uuid");

    const logoutSpy = vi
      .spyOn(authApi, "logout")
      .mockRejectedValueOnce(normalizeError({ status: 500 }));

    const result = await logoutAction();

    expect(logoutSpy).toHaveBeenCalledWith({ refreshToken: "active_rt" });
    expect("code" in result).toBe(false);
    expect(cookieJar.jar.has(COOKIE_KEYS.ACCESS_TOKEN)).toBe(false);
    expect(cookieJar.jar.has(COOKIE_KEYS.REFRESH_TOKEN)).toBe(false);
    expect(cookieJar.jar.get(COOKIE_KEYS.GUEST_ID)).toBe("guest_365d_uuid");
  });

  it("clearSessionCookiesAction: should clear access_token and refresh_token while preserving guest_id", async () => {
    cookieJar.jar.set(COOKIE_KEYS.ACCESS_TOKEN, "ghost_access_token");
    cookieJar.jar.set(COOKIE_KEYS.REFRESH_TOKEN, "ghost_refresh_token");
    cookieJar.jar.set(COOKIE_KEYS.GUEST_ID, "guest_persistent_uuid");

    await clearSessionCookiesAction();

    expect(cookieJar.jar.has(COOKIE_KEYS.ACCESS_TOKEN)).toBe(false);
    expect(cookieJar.jar.has(COOKIE_KEYS.REFRESH_TOKEN)).toBe(false);
    expect(cookieJar.jar.get(COOKIE_KEYS.GUEST_ID)).toBe("guest_persistent_uuid");
  });
});
