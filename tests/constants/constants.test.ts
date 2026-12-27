import { describe, it, expect } from "vitest";
import { COOKIE_KEYS, COOKIE_MAX_AGE } from "@/constants/cookies";
import { PAGINATION_LIMITS } from "@/constants/pagination";
import { UPLOAD_LIMITS } from "@/constants/upload";
import { QUERY_PARAMS_KEYS } from "@/constants/query-params";
import { AUTH_LIMITS, USERNAME_REGEX } from "@/modules/auth";
import { RESERVED_USERNAMES, PROFILE_LIMITS } from "@/modules/profile";

describe("2-Tier Constants Architecture", () => {
  describe("Global / Infrastructure Constants", () => {
    it("should export correct COOKIE_KEYS", () => {
      expect(COOKIE_KEYS.ACCESS_TOKEN).toBe("access_token");
      expect(COOKIE_KEYS.REFRESH_TOKEN).toBe("refresh_token");
      expect(COOKIE_KEYS.GUEST_ID).toBe("guest_id");
      expect(COOKIE_KEYS.SPLASH).toBe("trendify_splash");
      expect(COOKIE_KEYS.THEME).toBe("trendify_theme");
    });

    it("should export correct COOKIE_MAX_AGE", () => {
      expect(COOKIE_MAX_AGE.ACCESS).toBe(10680); // 2h58m
      expect(COOKIE_MAX_AGE.REFRESH).toBe(2592000); // 30 days
      expect(COOKIE_MAX_AGE.GUEST).toBe(31536000); // 1 year
      expect(COOKIE_MAX_AGE.THEME).toBe(31536000); // 1 year
    });

    it("should export global pagination and upload limits", () => {
      expect(PAGINATION_LIMITS.PAGINATION_LIMIT).toBe(20);
      expect(UPLOAD_LIMITS.MAX_IMAGE_SIZE_MB).toBe(10);
      expect(UPLOAD_LIMITS.MAX_VIDEO_SIZE_MB).toBe(100);
    });

    it("should have correct routing query params keys", () => {
      expect(QUERY_PARAMS_KEYS.CALLBACK_URL).toBe("callbackUrl");
    });
  });

  describe("Domain-Specific Constants", () => {
    it("should export auth domain constants properly", () => {
      expect(AUTH_LIMITS.MIN_USERNAME_LENGTH).toBe(3);
      expect(AUTH_LIMITS.MIN_PASSWORD_LENGTH).toBe(6);
      expect(AUTH_LIMITS.VERIFY_CODE_LENGTH).toBe(6);
      expect(USERNAME_REGEX.test("trendify_user.01")).toBe(true);
      expect(USERNAME_REGEX.test("Invalid-User!")).toBe(false);
    });

    it("should export profile domain constants and reserved usernames", () => {
      expect(PROFILE_LIMITS.MAX_USERNAME_LENGTH).toBe(30);
      expect(PROFILE_LIMITS.MAX_FULLNAME_LENGTH).toBe(50);
      expect(RESERVED_USERNAMES.has("admin")).toBe(true);
      expect(RESERVED_USERNAMES.has("root")).toBe(true);
      expect(RESERVED_USERNAMES.has("login")).toBe(true);
      expect(RESERVED_USERNAMES.has("regular_user_123")).toBe(false);
    });
  });
});
