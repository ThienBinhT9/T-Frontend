import { describe, expect, it } from "vitest";
import { compileRouteMatchers } from "@/utils/routes";
import { TRouteAccess } from "@/types/routes";

describe("Route Matcher Engine", () => {
  const routes: { path: string; access: TRouteAccess }[] = [
    { path: "/", access: "public" },
    { path: "/login", access: "guest" },
    { path: "/register", access: "guest" },
    { path: "/following", access: "private" },
    { path: "/u/[username]", access: "public" },
    { path: "/marketplace/[id]", access: "public" },
    { path: "/marketplace/create", access: "private" },
    { path: "/marketplace/[id]/reviews/[reviewId]", access: "public" },
  ];

  const matcher = compileRouteMatchers(routes);

  it("khớp route tĩnh O(1) chính xác", () => {
    const matchHome = matcher.findMatchingRoute("/");
    expect(matchHome?.path).toBe("/");
    expect(matchHome?.access).toBe("public");

    const matchLogin = matcher.findMatchingRoute("/login");
    expect(matchLogin?.path).toBe("/login");
    expect(matchLogin?.access).toBe("guest");

    const matchFollowing = matcher.findMatchingRoute("/following");
    expect(matchFollowing?.path).toBe("/following");
    expect(matchFollowing?.access).toBe("private");
  });

  it("khớp dynamic route và trích xuất đúng params", () => {
    const matchProfile = matcher.findMatchingRoute("/u/dophong");
    expect(matchProfile?.path).toBe("/u/[username]");
    expect(matchProfile?.access).toBe("public");
    expect(matchProfile?.params.username).toBe("dophong");

    const matchNested = matcher.findMatchingRoute("/marketplace/item-123/reviews/rev-456");
    expect(matchNested?.path).toBe("/marketplace/[id]/reviews/[reviewId]");
    expect(matchNested?.params.id).toBe("item-123");
    expect(matchNested?.params.reviewId).toBe("rev-456");
  });

  it("ưu tiên route cụ thể hơn (Specificity Priority)", () => {
    // /marketplace/create phải match trước /marketplace/[id]
    const matchCreate = matcher.findMatchingRoute("/marketplace/create");
    expect(matchCreate?.path).toBe("/marketplace/create");
    expect(matchCreate?.access).toBe("private");

    const matchItem = matcher.findMatchingRoute("/marketplace/item-99");
    expect(matchItem?.path).toBe("/marketplace/[id]");
    expect(matchItem?.access).toBe("public");
    expect(matchItem?.params.id).toBe("item-99");
  });

  it("trả về undefined nếu route không tồn tại trong registry", () => {
    expect(matcher.findMatchingRoute("/unknown-path")).toBeUndefined();
    expect(matcher.findMatchingRoute("/login/otp/unknown")).toBeUndefined();
  });
});
