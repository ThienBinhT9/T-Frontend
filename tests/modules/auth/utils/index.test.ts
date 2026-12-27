import { describe, expect, it } from "vitest";
import { getUserType, resolveSafeCallbackUrl, type IUser } from "@/modules/auth";

describe("Auth Module / Utils", () => {
  describe("getUserType", () => {
    const mockStandardUser: IUser = {
      id: "usr_123",
      email: "buyer@trendify.vn",
      username: "trendify_buyer",
      fullName: "Trendify Buyer",
    };

    it("should return 'standard' when user has a valid id", () => {
      expect(getUserType(mockStandardUser)).toBe("standard");
    });

    it("should return 'anonymous' when user is null, undefined, omitted, or has empty id", () => {
      expect(getUserType(null)).toBe("anonymous");
      expect(getUserType(undefined)).toBe("anonymous");
      expect(getUserType()).toBe("anonymous");
      expect(getUserType({ ...mockStandardUser, id: "" })).toBe("anonymous");
    });
  });

  describe("resolveSafeCallbackUrl", () => {
    it("should allow valid internal relative paths with query strings and hashes", () => {
      expect(resolveSafeCallbackUrl("/following")).toBe("/following");
      expect(resolveSafeCallbackUrl("/marketplace?category=shoes#top")).toBe(
        "/marketplace?category=shoes#top",
      );
      expect(resolveSafeCallbackUrl("  /settings/privacy  ")).toBe("/settings/privacy");
    });

    it("should block Open Redirect attacks (external URLs, protocol-relative //, backslash /\\, javascript:)", () => {
      expect(resolveSafeCallbackUrl("https://evil.com/phish")).toBe("/");
      expect(resolveSafeCallbackUrl("http://evil.com")).toBe("/");
      expect(resolveSafeCallbackUrl("//evil.com/steal")).toBe("/");
      expect(resolveSafeCallbackUrl("/\\evil.com")).toBe("/");
      expect(resolveSafeCallbackUrl("javascript:alert(1)")).toBe("/");
    });

    it("should prevent infinite redirect loops back to guest auth routes (/login, /register)", () => {
      expect(resolveSafeCallbackUrl("/login")).toBe("/");
      expect(resolveSafeCallbackUrl("/login?sessionExpired=true")).toBe("/");
      expect(resolveSafeCallbackUrl("/register")).toBe("/");
    });

    it("should return custom fallback when rawUrl is empty or invalid", () => {
      expect(resolveSafeCallbackUrl(null)).toBe("/");
      expect(resolveSafeCallbackUrl(undefined, "/explore")).toBe("/explore");
      expect(resolveSafeCallbackUrl("", "/explore")).toBe("/explore");
    });
  });
});
