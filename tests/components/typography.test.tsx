import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { Text, type TTextColor, type TTextElement, type TTextVariant } from "@/components/common";

describe("Unified <Text /> Typography Primitive", () => {
  describe("Default Semantic HTML Element & Variant Mapping", () => {
    const expectedCases: Array<{
      variant: TTextVariant;
      expectedTag: TTextElement;
      expectedClasses: string[];
    }> = [
      {
        variant: "display",
        expectedTag: "h1",
        expectedClasses: ["font-heading", "text-typo-display", "font-bold", "tracking-tight"],
      },
      {
        variant: "h1",
        expectedTag: "h1",
        expectedClasses: ["font-heading", "text-typo-h1", "font-bold", "tracking-tight"],
      },
      {
        variant: "h2",
        expectedTag: "h2",
        expectedClasses: ["font-heading", "text-typo-h2", "font-semibold", "tracking-tight"],
      },
      {
        variant: "h3",
        expectedTag: "h3",
        expectedClasses: ["font-heading", "text-typo-h3", "font-semibold", "tracking-tight"],
      },
      {
        variant: "subheading",
        expectedTag: "h4",
        expectedClasses: ["font-sans", "text-typo-subheading", "font-semibold"],
      },
      {
        variant: "body-lg",
        expectedTag: "p",
        expectedClasses: ["font-sans", "text-typo-body-lg", "font-normal"],
      },
      {
        variant: "body",
        expectedTag: "p",
        expectedClasses: ["font-sans", "text-typo-body", "font-normal"],
      },
      {
        variant: "subtext",
        expectedTag: "p",
        expectedClasses: ["font-sans", "text-typo-subtext", "font-normal"],
      },
      {
        variant: "caption",
        expectedTag: "span",
        expectedClasses: ["font-sans", "text-typo-caption", "font-normal"],
      },
      {
        variant: "overline",
        expectedTag: "span",
        expectedClasses: [
          "font-sans",
          "text-typo-overline",
          "font-semibold",
          "uppercase",
          "tracking-wider",
        ],
      },
    ];

    it.each(expectedCases)(
      "renders <$expectedTag> with expected token classes for variant='$variant'",
      ({ variant, expectedTag, expectedClasses }) => {
        const html = renderToString(<Text variant={variant}>Nội dung thử nghiệm</Text>);
        expect(html.startsWith(`<${expectedTag} `)).toBe(true);
        expect(html.endsWith(`</${expectedTag}>`)).toBe(true);
        expect(html).toContain("text-foreground");
        for (const cls of expectedClasses) {
          expect(html).toContain(cls);
        }
      },
    );

    it("defaults to variant='body' (<p>) when no props are supplied", () => {
      const html = renderToString(<Text>Mặc định là chữ chính 15px</Text>);
      expect(html.startsWith("<p ")).toBe(true);
      expect(html).toContain("text-typo-body");
      expect(html).toContain("font-sans");
      expect(html).toContain("text-foreground");
    });
  });

  describe("Polymorphic `as` & Label Accessibility", () => {
    it("decouples SEO HTML tag from visual size (e.g. as='h1' with variant='h3')", () => {
      const html = renderToString(
        <Text as="h1" variant="h3">
          Tiêu đề SEO H1 kích thước H3
        </Text>,
      );
      expect(html.startsWith("<h1 ")).toBe(true);
      expect(html).toContain("text-typo-h3");
      expect(html).toContain("font-heading");
    });

    it("supports as='label' with htmlFor attribute for form controls", () => {
      const html = renderToString(
        <Text as="label" htmlFor="email-input" variant="subtext" weight="semibold">
          Địa chỉ Email
        </Text>,
      );
      expect(html.startsWith("<label ")).toBe(true);
      expect(html).toContain('for="email-input"');
      expect(html).toContain("text-typo-subtext");
      expect(html).toContain("font-semibold");
    });
  });

  describe("Orthogonal Prop Overrides & Conflict-Free Merging", () => {
    it("cleanly overrides default variant weight and font without duplicate Tailwind classes", () => {
      const html = renderToString(
        <Text variant="h1" weight="medium" font="mono">
          34.990.000 ₫
        </Text>,
      );
      expect(html).toContain("text-typo-h1");
      expect(html).toContain("font-medium");
      expect(html).not.toContain("font-bold");
      expect(html).toContain("font-mono");
      expect(html).not.toContain("font-heading");
    });

    it("maps all 8 semantic colors without stripping text-typo-* size classes", () => {
      const colorMap: Record<TTextColor, string> = {
        default: "text-foreground",
        muted: "text-muted-foreground",
        brand: "text-brand",
        danger: "text-status-danger",
        success: "text-status-success",
        warning: "text-status-warning",
        info: "text-status-info",
        inherit: "text-inherit",
      };

      for (const [color, expectedClass] of Object.entries(colorMap)) {
        const html = renderToString(
          <Text variant="subtext" color={color as TTextColor}>
            Màu chữ ngữ nghĩa
          </Text>,
        );
        expect(html).toContain("text-typo-subtext");
        expect(html).toContain(expectedClass);
      }
    });

    it("applies align, lineClamp, truncate, tabular, and strikethrough modifiers", () => {
      const clampedHtml = renderToString(
        <Text variant="body" align="center" lineClamp={2}>
          Đoạn mô tả dài bị giới hạn 2 dòng
        </Text>,
      );
      expect(clampedHtml).toContain("text-center");
      expect(clampedHtml).toContain("line-clamp-2");

      const oldPriceHtml = renderToString(
        <Text
          as="span"
          variant="caption"
          color="muted"
          font="mono"
          tabular
          strikethrough
          truncate
        >
          36.990.000 ₫
        </Text>,
      );
      expect(oldPriceHtml).toContain("font-mono");
      expect(oldPriceHtml).toContain("tabular-nums");
      expect(oldPriceHtml).toContain("line-through");
      expect(oldPriceHtml).toContain("truncate");
      expect(oldPriceHtml).toContain("text-muted-foreground");
    });
  });
});
