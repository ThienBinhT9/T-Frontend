import type { Metadata } from "next";
import "../globals.css";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/config/i18n";
import { appConfig } from "@/config/app";
import { parseTheme } from "@/utils/theme";
import { COOKIE_KEYS } from "@/constants/cookies";
import { Progressing, ThemeScript, Toaster } from "@/components/common";
import { fontVariables } from "@/styles/fonts";
import { getServerCookie } from "@/utils/cookies";
import { QueryProvider } from "@/providers";

export const metadata: Metadata = {
  title: { default: appConfig.appName, template: `%s · ${appConfig.appName}` },
  description: "Trendify — mạng xã hội và chợ mua sắm.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

async function getInitialTheme() {
  const themeCookie = await getServerCookie(COOKIE_KEYS.THEME);
  const theme = parseTheme(themeCookie);

  return { theme };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const currentParams = await params;

  if (!hasLocale(routing.locales, currentParams.locale)) {
    notFound();
  }

  const { theme } = await getInitialTheme();

  return (
    <html
      lang={currentParams.locale}
      data-theme={theme === "system" ? undefined : theme}
      className={`${fontVariables} ${theme === "dark" ? theme : ""} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider locale={currentParams.locale}>
          <QueryProvider>
            {children}
            <Toaster />
            <Progressing />
          </QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
