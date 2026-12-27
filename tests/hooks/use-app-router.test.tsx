import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockPrefetch = vi.fn();

vi.mock("@/utils/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    prefetch: mockPrefetch,
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

import { useAppRouter } from "@/hooks/useAppRouter";
import { TAppHref } from "@/types/routes";

describe("useAppRouter Hook", () => {
  it("nên trả về các hàm route push, replace, prefetch với SSR safety", () => {
    let routerInstance: ReturnType<typeof useAppRouter> | null = null;

    function TestComponent() {
      routerInstance = useAppRouter();
      return <div>Test</div>;
    }

    renderToString(<TestComponent />);

    expect(routerInstance).not.toBeNull();
    if (routerInstance) {
      // In SSR (typeof window === "undefined"), push/replace/prefetch don't call client router
      (routerInstance as ReturnType<typeof useAppRouter>).push("/login" as TAppHref);
      expect(mockPush).not.toHaveBeenCalled();

      (routerInstance as ReturnType<typeof useAppRouter>).replace("/feed" as TAppHref);
      expect(mockReplace).not.toHaveBeenCalled();

      (routerInstance as ReturnType<typeof useAppRouter>).prefetch("/register" as TAppHref);
      expect(mockPrefetch).not.toHaveBeenCalled();
    }
  });
});
