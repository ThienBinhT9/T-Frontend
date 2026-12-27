import type { MetadataRoute } from "next";
import { routing } from "@/config/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://trendify.com";

  return routing.locales.map((locale) => ({
    url: `${baseUrl}/${locale}`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: 1.0,
    alternates: {
      languages: {
        vi: `${baseUrl}/vi`,
        en: `${baseUrl}/en`,
      },
    },
  }));
}
