import { z } from "zod";
import { PROFILE_LIMITS, RESERVED_USERNAMES } from "@/modules/profile";
import { AUTH_LIMITS, USERNAME_REGEX } from "../constants";

export const loginSchema = z.object({
  email: z.email("validation.invalidEmail"),
  password: z.string().min(AUTH_LIMITS.MIN_PASSWORD_LENGTH, "validation.passwordMin"),
});

export const registerSchema = z.object({
  email: z.email("validation.invalidEmail"),
  username: z
    .string()
    .trim()
    .min(AUTH_LIMITS.MIN_USERNAME_LENGTH, "validation.usernameMin")
    .max(PROFILE_LIMITS.MAX_USERNAME_LENGTH, "validation.usernameMax")
    .refine(
      (val) => !RESERVED_USERNAMES.has(val.toLowerCase()),
      "validation.usernameReserved",
    )
    .regex(USERNAME_REGEX, "validation.usernameFormat"),
  fullName: z
    .string()
    .trim()
    .min(1, "validation.fullNameRequired")
    .max(PROFILE_LIMITS.MAX_FULLNAME_LENGTH, "validation.fullNameMax"),
  password: z.string().min(AUTH_LIMITS.MIN_PASSWORD_LENGTH, "validation.passwordMin"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
