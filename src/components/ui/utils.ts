import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const customTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          "text-typo": [
            "display",
            "h1",
            "h2",
            "h3",
            "subheading",
            "body-lg",
            "body",
            "subtext",
            "caption",
            "overline",
          ],
        },
      ],
    },
  },
});

/**
 * Merges Tailwind classes cleanly using clsx and extended tailwind-merge.
 * Colocated in src/components/ui/ to adhere to Trendify Modular Architecture (zero-lib pollution).
 */
export function cn(...inputs: ClassValue[]) {
  return customTwMerge(clsx(inputs));
}
