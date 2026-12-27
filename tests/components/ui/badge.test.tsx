import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { Badge } from "@/components/ui/badge";

describe("Badge UI Component", () => {
  it("should render default badge with primary tokens", () => {
    const html = renderToString(<Badge>Mới</Badge>);
    expect(html).toContain("bg-primary");
    expect(html).toContain("text-primary-foreground");
    expect(html).toContain("Mới");
  });

  it("should render secondary variant with Sage Pastel tokens", () => {
    const html = renderToString(<Badge variant="secondary">Trending</Badge>);
    expect(html).toContain("bg-secondary");
    expect(html).toContain("text-secondary-foreground");
  });

  it("should render outline variant", () => {
    const html = renderToString(<Badge variant="outline">Outline</Badge>);
    expect(html).toContain("border");
    expect(html).toContain("border-border");
  });
});
