import { AUTH_ROUTES } from "@/modules/auth/routes";
import { FEED_ROUTES } from "@/modules/feed/routes";
import { MARKETPLACE_ROUTES } from "@/modules/marketplace/routes";
import { PROFILE_ROUTES } from "@/modules/profile/routes";
import { SETTINGS_ROUTES } from "@/modules/settings/routes";
import { TRouteAccess } from "@/types/routes";
import { compileRouteMatchers } from "@/utils/routes";

export const APP_ROUTES = {
  auth: AUTH_ROUTES,
  feed: FEED_ROUTES,
  marketplace: MARKETPLACE_ROUTES,
  profile: PROFILE_ROUTES,
  settings: SETTINGS_ROUTES,
} as const;

export function getAllRoutes() {
  return Object.values(APP_ROUTES).flatMap((moduleRoutes) => Object.values(moduleRoutes));
}

function getRoutesByAccess(access: TRouteAccess) {
  return getAllRoutes()
    .filter((route) => route.access === access)
    .map((route) => route.path);
}

export const ROUTER_ACCESS = {
  guest: getRoutesByAccess("guest"),
  private: getRoutesByAccess("private"),
};

export const ROUTER_REDIRECTS = {
  authenticated: APP_ROUTES.feed.home.path,
  unauthenticated: APP_ROUTES.auth.login.path,
} as const;

export const routeMatcher = compileRouteMatchers(getAllRoutes());
