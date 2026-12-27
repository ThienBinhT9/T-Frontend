import { env } from "./env";
import { routing } from "./i18n";

export const appConfig = {
  env: env.NEXT_PUBLIC_ENV ?? env.NODE_ENV ?? "development",
  serverApiUrl: env.API_URL ?? env.NEXT_PUBLIC_API_URL ?? "",
  apiPrefix: "/api/v1",
  appUrl: env.NEXT_PUBLIC_APP_URL ?? "",
  apiUrl: env.NEXT_PUBLIC_API_URL ?? "",
  appName: env.NEXT_PUBLIC_APP_NAME ?? "Trendify",
  locales: routing.locales,
  defaultLocale: routing.defaultLocale,
  author: {
    email: env.NEXT_PUBLIC_AUTHOR_EMAIL,
    phone: env.NEXT_PUBLIC_AUTHOR_PHONE,
  },
};
