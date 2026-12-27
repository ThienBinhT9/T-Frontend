import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  getClientCookie,
  setClientCookie,
  deleteClientCookie,
  getGuestId,
  setGuestId,
  ensureGuestId,
} from "@/utils/cookies";
import { COOKIE_KEYS, COOKIE_MAX_AGE, COOKIE_OPTIONS } from "@/constants/cookies";
import type { TCookieStore } from "@/types/cookies";

describe("Client Cookie Utilities", () => {
  let mockCookie = "";

  beforeEach(() => {
    mockCookie = "";
    Object.defineProperty(globalThis, "document", {
      value: {
        get cookie() {
          return mockCookie;
        },
        set cookie(val: string) {
          if (val.includes("max-age=0")) {
            const key = val.split("=")[0].trim();
            mockCookie = mockCookie
              .split(";")
              .map((c) => c.trim())
              .filter((c) => !c.startsWith(key + "="))
              .join("; ");
          } else {
            const pair = val.split(";")[0].trim();
            const key = pair.split("=")[0];
            const remaining = mockCookie
              .split(";")
              .map((c) => c.trim())
              .filter((c) => Boolean(c) && !c.startsWith(key + "="));
            mockCookie = [...remaining, pair].join("; ");
          }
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

  describe("getClientCookie", () => {
    it("should return null when cookie is not found", () => {
      expect(getClientCookie(COOKIE_KEYS.THEME)).toBeNull();
    });

    it("should return the decoded cookie value when present", () => {
      document.cookie = `${COOKIE_KEYS.THEME}=dark; path=/; SameSite=lax`;
      expect(getClientCookie(COOKIE_KEYS.THEME)).toBe("dark");
    });

    it("should return null in SSR environment when document is undefined", () => {
      // @ts-expect-error simulate SSR
      delete globalThis.document;
      expect(getClientCookie(COOKIE_KEYS.THEME)).toBeNull();
    });
  });

  describe("setClientCookie", () => {
    it("should set a cookie with default options", () => {
      setClientCookie(COOKIE_KEYS.THEME, "light");
      expect(getClientCookie(COOKIE_KEYS.THEME)).toBe("light");
    });

    it("should set a cookie with custom maxAge", () => {
      setClientCookie(COOKIE_KEYS.THEME, "dark", {
        maxAge: COOKIE_MAX_AGE.THEME,
      });
      expect(getClientCookie(COOKIE_KEYS.THEME)).toBe("dark");
    });

    it("should not throw in SSR environment", () => {
      // @ts-expect-error simulate SSR
      delete globalThis.document;
      expect(() => setClientCookie(COOKIE_KEYS.THEME, "dark")).not.toThrow();
    });
  });

  describe("deleteClientCookie", () => {
    it("should delete an existing cookie", () => {
      setClientCookie(COOKIE_KEYS.THEME, "dark");
      expect(getClientCookie(COOKIE_KEYS.THEME)).toBe("dark");

      deleteClientCookie(COOKIE_KEYS.THEME);
      expect(getClientCookie(COOKIE_KEYS.THEME)).toBeNull();
    });

    it("should not throw in SSR environment", () => {
      // @ts-expect-error simulate SSR
      delete globalThis.document;
      expect(() => deleteClientCookie(COOKIE_KEYS.THEME)).not.toThrow();
    });
  });

  describe("Guest ID Server Cookie Helpers", () => {
    function createMockStore(initialGuestId?: string) {
      const jar = new Map<string, string>();
      if (initialGuestId) {
        jar.set(COOKIE_KEYS.GUEST_ID, initialGuestId);
      }

      const setSpy = vi.fn((opts: { name: string; value: string }) => {
        jar.set(opts.name, opts.value);
      });

      const store = {
        get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
        set: setSpy,
        delete: (name: string) => jar.delete(name),
      } as unknown as TCookieStore;

      return { jar, store, setSpy };
    }

    it("should provision a new guest_id with 1-year maxAge when missing", async () => {
      const { store, setSpy } = createMockStore();

      const created = await ensureGuestId(store);

      expect(created).toBeTruthy();
      expect(await getGuestId(store)).toBe(created);
      expect(setSpy).toHaveBeenCalledWith({
        name: COOKIE_KEYS.GUEST_ID,
        value: created,
        ...COOKIE_OPTIONS,
        maxAge: COOKIE_MAX_AGE.GUEST,
      });
    });

    it("should preserve existing guest_id and return null without overwriting", async () => {
      const { store, setSpy } = createMockStore("guest_existing_123");

      const created = await ensureGuestId(store);

      expect(created).toBeNull();
      expect(await getGuestId(store)).toBe("guest_existing_123");
      expect(setSpy).not.toHaveBeenCalled();
    });

    it("should skip provisioning when skip=true (e.g. prefetch requests)", async () => {
      const { store, setSpy } = createMockStore();

      const created = await ensureGuestId(store, true);

      expect(created).toBeNull();
      expect(await getGuestId(store)).toBeUndefined();
      expect(setSpy).not.toHaveBeenCalled();

      await setGuestId("guest_manual", store);
      expect(await getGuestId(store)).toBe("guest_manual");
    });
  });
});
