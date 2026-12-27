import { getRequestConfig } from "next-intl/server";
import { defineRouting } from "next-intl/routing";
import { hasLocale } from "next-intl";

export const routing = defineRouting({
  locales: ["vi", "en"],
  defaultLocale: "vi",
  localePrefix: "always",
});

export type TLocale = (typeof routing.locales)[number];

const sources = {
  common: (l: TLocale) => import(`@/locales/trendify.${l}.json`),
  auth: (l: TLocale) => import(`@/modules/auth/locales/auth.${l}.json`),
  feed: (l: TLocale) => import(`@/modules/feed/locales/feed.${l}.json`),
  profile: (l: TLocale) => import(`@/modules/profile/locales/profile.${l}.json`),
  insights: (l: TLocale) => import(`@/modules/insights/locales/insights.${l}.json`),
  settings: (l: TLocale) => import(`@/modules/settings/locales/settings.${l}.json`),
  marketplace: (l: TLocale) => import(`@/modules/marketplace/locales/marketplace.${l}.json`),
};

async function loadMessages(locale: TLocale) {
  const entries = await Promise.all(
    Object.entries(sources).map(async ([namespace, load]) => {
      try {
        return [namespace, (await load(locale)).default];
      } catch (e) {
        console.error(`[i18n] Missing "${namespace}" for "${locale}"`, e);
        return [namespace, {}];
      }
    }),
  );
  return Object.fromEntries(entries);
}

export default getRequestConfig(async (context) => {
  const requested = await context.requestLocale;
  const currentLocale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale: currentLocale,
    timeZone: "Asia/Ho_Chi_Minh",
    messages: await loadMessages(currentLocale),
  };
});
