"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "@/utils/navigation";
import { routing, type TLocale } from "@/config/i18n";

interface ILanguageSwitcherProps {
  currentLocale: TLocale;
}

export function LanguageSwitcher({ currentLocale }: ILanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const handleLocaleChange = (nextLocale: TLocale) => {
    if (nextLocale === currentLocale) return;

    startTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  };

  return (
    <div className="flex items-center gap-1.5 p-1 rounded-full bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/60 shadow-xs">
      {routing.locales.map((locale) => {
        const isActive = locale === currentLocale;
        return (
          <button
            key={locale}
            type="button"
            disabled={isPending || isActive}
            onClick={() => handleLocaleChange(locale)}
            className={`px-3 py-1 rounded-full transition-all text-xs font-medium cursor-pointer ${
              isActive
                ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-900 dark:text-zinc-50 font-semibold"
                : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            } ${isPending ? "opacity-50 cursor-wait" : ""}`}
            aria-label={`Switch to ${locale === "vi" ? "Tiếng Việt" : "English"}`}
          >
            {locale === "vi" ? "🇻🇳 Tiếng Việt" : "🇬🇧 English"}
          </button>
        );
      })}
    </div>
  );
}
