import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { parseTheme, resolveEffectiveTheme, getClientTheme, setThemeCookie } from "@/utils/theme";
import { COOKIE_KEYS } from "@/constants/cookies";

describe("Theme Engine Utilities (SSR Cookie-First)", () => {
  let mockCookie = "";

  beforeEach(() => {
    mockCookie = "";
    Object.defineProperty(globalThis, "document", {
      value: {
        get cookie() {
          return mockCookie;
        },
        set cookie(val: string) {
          const pair = val.split(";")[0].trim();
          const key = pair.split("=")[0];
          const remaining = mockCookie
            .split(";")
            .map((c) => c.trim())
            .filter((c) => Boolean(c) && !c.startsWith(key + "="));
          mockCookie = [...remaining, pair].join("; ");
        },
      },
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    // @ts-expect-error cleanup document in node environment
    delete globalThis.document;
  });

  it("should have correct theme cookie key", () => {
    expect(COOKIE_KEYS.THEME).toBe("trendify_theme");
  });

  it("should get and set client theme via cookies", () => {
    expect(getClientTheme()).toBe("system");
    setThemeCookie("dark");
    expect(getClientTheme()).toBe("dark");
    setThemeCookie("light");
    expect(getClientTheme()).toBe("light");
  });

  describe("parseTheme", () => {
    it("should parse valid theme strings", () => {
      expect(parseTheme("light")).toBe("light");
      expect(parseTheme("dark")).toBe("dark");
      expect(parseTheme("system")).toBe("system");
    });

    it("should fallback to 'system' for invalid or undefined values", () => {
      expect(parseTheme(undefined)).toBe("system");
      expect(parseTheme("")).toBe("system");
      expect(parseTheme("unknown")).toBe("system");
      expect(parseTheme(null as unknown as string)).toBe("system");
    });
  });

  describe("resolveEffectiveTheme", () => {
    it("should resolve explicit light and dark themes regardless of system preference", () => {
      expect(resolveEffectiveTheme("light", true)).toBe("light");
      expect(resolveEffectiveTheme("light", false)).toBe("light");
      expect(resolveEffectiveTheme("dark", true)).toBe("dark");
      expect(resolveEffectiveTheme("dark", false)).toBe("dark");
    });

    it("should resolve system theme according to OS preference", () => {
      expect(resolveEffectiveTheme("system", true)).toBe("dark");
      expect(resolveEffectiveTheme("system", false)).toBe("light");
    });
  });
});
