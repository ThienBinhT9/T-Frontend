import { defineRoute } from "@/utils/routes";

export const FEED_ROUTES = {
  home: defineRoute({ path: "/", access: "public" }),

  following: defineRoute({ path: "/following", access: "private" }),
} as const;
