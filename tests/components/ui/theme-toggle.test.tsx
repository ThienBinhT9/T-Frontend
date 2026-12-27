import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { ThemeToggle } from "@/components/ui/theme-toggle";

describe("ThemeToggle UI Component", () => {
  it("should render with accessible aria-label and 44px touch target (min-h-11)", () => {
    const html = renderToString(<ThemeToggle />);
    expect(html).toContain("min-h-11");
    expect(html).toContain("min-w-11");
    expect(html).toContain("aria-label");
  });
});
