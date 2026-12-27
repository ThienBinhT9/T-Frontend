import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";
import { appConfig } from "@/config/app";

const withNextIntl = createNextIntlPlugin("./src/config/i18n.ts");

const nextConfig: NextConfig = {
  async rewrites() {
    if (!appConfig.serverApiUrl) {
      return [];
    }

    return [
      {
        source: `${appConfig.apiPrefix}/:path*`,
        destination: `${appConfig.serverApiUrl}/:path*`,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
