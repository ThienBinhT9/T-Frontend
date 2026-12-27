import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";

// Mock next/navigation
vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();
  return {
    ...actual,
    useServerInsertedHTML: vi.fn((cb: () => React.ReactNode) => cb()),
    usePathname: vi.fn(() => "/vi"),
  };
});

import { ThemeScript } from "@/components/common/theme-script";

describe("ThemeScript Component", () => {
  it("should return null in component tree to prevent React 19 script warning", () => {
    const html = renderToString(<ThemeScript />);
    expect(html).toBe("");
  });
});
