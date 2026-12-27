import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { Text } from "@/components/common";

describe("E2E Vietnamese Typography & Hybrid Social/Marketplace Seam", () => {
  it("renders complex Vietnamese tone marks, inline username emphasis, and tabular VND pricing", () => {
    const complexVietnameseTitle =
      "Trải nghiệm mua sắm thông minh: Phở tái nạm gầu, ếch xào lăn, ốc bươu hấp sả, mực một nắng nướng muối ớt!";

    const html = renderToString(
      <section className="p-4">
        <Text variant="h1">{complexVietnameseTitle}</Text>
        <Text variant="body" className="mt-2">
          <Text as="strong" weight="semibold">
            @minh_anh
          </Text>{" "}
          chia sẻ đặc sản ba miền hội tụ: ắ, ằ, ẳ, ẵ, ặ, ế, ề, ể, ễ, ệ, ố, ồ, ổ, ỗ, ộ, ứ, ờ, ở,
          ỡ, ợ.
        </Text>
        <div className="flex items-baseline gap-2 mt-4">
          <Text as="span" variant="subtext" color="muted">
            Giá niêm yết:
          </Text>
          <Text as="span" variant="subheading" font="mono" weight="semibold" tabular>
            3.450.000 ₫
          </Text>
        </div>
      </section>,
    );

    expect(html).toContain("Trải nghiệm mua sắm thông minh");
    expect(html).toContain("Phở tái nạm gầu");
    expect(html).toContain("@minh_anh");
    expect(html).toContain("font-heading");
    expect(html).toContain("font-sans");
    expect(html).toContain("font-mono");
    expect(html).toContain("tabular-nums");
    expect(html).toContain("3.450.000 ₫");
  });

  it("integrates cleanly inside an E-commerce Product Card Seam with strikethrough original price", () => {
    const html = renderToString(
      <article className="border border-border rounded-xl p-4 bg-card text-card-foreground">
        <Text variant="overline" color="brand">
          Chính hãng
        </Text>
        <Text variant="h3" lineClamp={1}>
          Giày Sneaker Trendify Pro Max 2026
        </Text>
        <Text variant="subtext" color="muted" lineClamp={2} className="mt-1">
          Phiên bản giới hạn dành riêng cho 300k thành viên Trendify.
        </Text>
        <div className="mt-3 flex justify-between items-center">
          <div className="flex items-baseline gap-2">
            <Text as="span" variant="subheading" font="mono" weight="semibold" tabular>
              1.890.000 ₫
            </Text>
            <Text as="span" variant="caption" color="muted" font="mono" tabular strikethrough>
              2.290.000 ₫
            </Text>
          </div>
          <Text as="span" variant="caption" color="success" weight="medium">
            Còn hàng
          </Text>
        </div>
      </article>,
    );

    expect(html).toContain("Giày Sneaker Trendify Pro Max 2026");
    expect(html).toContain("1.890.000 ₫");
    expect(html).toContain("2.290.000 ₫");
    expect(html).toContain("line-through");
    expect(html).toContain("text-status-success");
    expect(html).toContain("Còn hàng");
  });
});
