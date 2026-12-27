import { describe, it, expect } from "vitest";
import { routing } from "@/config/i18n";
import { APP_ROUTES, ROUTER_ACCESS, ROUTER_REDIRECTS } from "@/config/routes";

describe("Proxy & Route Guarding Logic", () => {
  it("should have correct guest and private access lists", () => {
    expect(ROUTER_ACCESS.guest).toContain(APP_ROUTES.auth.login.path);
    expect(ROUTER_ACCESS.private).toContain(APP_ROUTES.feed.following.path);
  });

  it("should correctly identify path without locale", () => {
    const stripLocale = (pathname: string) => pathname.replace(/^\/(vi|en)/, "") || "/";

    expect(stripLocale("/vi/login")).toBe("/login");
    expect(stripLocale("/vi")).toBe("/");
    expect(stripLocale("/en")).toBe("/");
  });

  it("should correctly resolve redirect URL with locale", () => {
    const currentLocale = routing.defaultLocale;
    const homeRedirect = `/${currentLocale}${ROUTER_REDIRECTS.authenticated}`;
    const loginRedirect = `/${currentLocale}${ROUTER_REDIRECTS.unauthenticated}`;

    expect(homeRedirect).toBe("/vi/");
    expect(loginRedirect).toBe("/vi/login");
  });
});
