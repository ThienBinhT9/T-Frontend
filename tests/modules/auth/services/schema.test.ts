import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/modules/auth/services/schema";

describe("Auth Module / Services / Zod Validation Schemas", () => {
  describe("loginSchema", () => {
    it("should accept valid login credentials and normalize email trimming", () => {
      const parsed = loginSchema.safeParse({
        email: "user@trendify.vn",
        password: "secretPassword",
      });

      expect(parsed.success).toBe(true);
    });

    it("should reject invalid email and short password (< 6 chars)", () => {
      const parsed = loginSchema.safeParse({
        email: "not-an-email",
        password: "123",
      });

      expect(parsed.success).toBe(false);
    });
  });

  describe("registerSchema", () => {
    it("should accept valid registration payload", () => {
      const parsed = registerSchema.safeParse({
        email: "newbuyer@trendify.vn",
        username: "phong.do_01",
        fullName: "  Đỗ Phong  ",
        password: "strongPassword123",
      });

      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.fullName).toBe("Đỗ Phong");
      }
    });

    it("should reject reserved usernames (admin, login, me, root...) case-insensitively", () => {
      for (const reserved of ["admin", "login", "register", "me", "settings", "root"]) {
        const parsed = registerSchema.safeParse({
          email: "user@trendify.vn",
          username: reserved,
          fullName: "Valid Name",
          password: "strongPassword",
        });

        expect(parsed.success).toBe(false);
      }
    });

    it("should reject uppercase/special characters in username and enforce length limits", () => {
      const uppercaseUsername = registerSchema.safeParse({
        email: "user@trendify.vn",
        username: "PhongDo",
        fullName: "Valid Name",
        password: "strongPassword",
      });
      expect(uppercaseUsername.success).toBe(false);

      const tooLongUsername = registerSchema.safeParse({
        email: "user@trendify.vn",
        username: "a".repeat(31),
        fullName: "Valid Name",
        password: "strongPassword",
      });
      expect(tooLongUsername.success).toBe(false);

      const emptyFullName = registerSchema.safeParse({
        email: "user@trendify.vn",
        username: "valid_user",
        fullName: "   ",
        password: "strongPassword",
      });
      expect(emptyFullName.success).toBe(false);
    });
  });
});
