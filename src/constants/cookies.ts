import { appConfig } from "@/config/app";

export const COOKIE_KEYS = {
  ACCESS_TOKEN: "access_token",
  REFRESH_TOKEN: "refresh_token",
  GUEST_ID: "guest_id",
  SPLASH: "trendify_splash",
  THEME: "trendify_theme",
} as const;

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: appConfig.env === "production",
  sameSite: "lax" as const,
  path: "/",
} as const;

export const COOKIE_MAX_AGE = {
  ACCESS: 60 * 60 * 3 - 60 * 2,
  REFRESH: 60 * 60 * 24 * 30,
  GUEST: 60 * 60 * 24 * 365,
  THEME: 60 * 60 * 24 * 365,
} as const;
