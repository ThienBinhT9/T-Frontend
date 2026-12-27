import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";

describe("Card UI Component", () => {
  it("should render Card container with semantic card tokens", () => {
    const html = renderToString(
      <Card>
        <CardHeader>
          <CardTitle>Tiêu đề</CardTitle>
          <CardDescription>Mô tả ngắn</CardDescription>
        </CardHeader>
        <CardContent>Nội dung</CardContent>
        <CardFooter>Chân thẻ</CardFooter>
      </Card>,
    );

    expect(html).toContain("bg-card");
    expect(html).toContain("text-card-foreground");
    expect(html).toContain("border-border");
    expect(html).toContain("text-muted-foreground");
    expect(html).toContain("Tiêu đề");
    expect(html).toContain("Mô tả ngắn");
    expect(html).toContain("Nội dung");
    expect(html).toContain("Chân thẻ");
  });
});
