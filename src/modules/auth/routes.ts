import { defineRoute } from "@/utils/routes";

export const AUTH_ROUTES = {
  login: defineRoute({ path: "/login", access: "guest" }),

  register: defineRoute({ path: "/register", access: "guest" }),
} as const;
