import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { Button } from "@/components/ui/button";

describe("Button UI Component (WCAG 2.2 44px Touch Target)", () => {
  it("should render with default primary variant and 44px min-height (min-h-11)", () => {
    const html = renderToString(<Button>Bấm vào đây</Button>);
    expect(html).toContain("min-h-11");
    expect(html).toContain("bg-primary");
    expect(html).toContain("text-primary-foreground");
    expect(html).toContain("Bấm vào đây");
  });

  it("should render secondary variant with Sage Pastel tokens", () => {
    const html = renderToString(<Button variant="secondary">Nút phụ</Button>);
    expect(html).toContain("bg-secondary");
    expect(html).toContain("text-secondary-foreground");
  });

  it("should render outline variant with border token", () => {
    const html = renderToString(<Button variant="outline">Đường viền</Button>);
    expect(html).toContain("border");
    expect(html).toContain("border-border");
  });

  it("should render destructive variant with danger token", () => {
    const html = renderToString(<Button variant="destructive">Xoá</Button>);
    expect(html).toContain("bg-destructive");
  });

  it("should have dual focus ring for accessibility", () => {
    const html = renderToString(<Button>Focus test</Button>);
    expect(html).toContain("focus-visible:ring-2");
    expect(html).toContain("focus-visible:ring-ring");
  });

  it("should apply disabled attribute and styles when disabled", () => {
    const html = renderToString(<Button disabled>Vô hiệu</Button>);
    expect(html).toContain("disabled");
    expect(html).toContain("disabled:opacity-50");
  });
});
