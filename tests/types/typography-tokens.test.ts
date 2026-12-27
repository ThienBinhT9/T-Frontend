import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { TTextVariant } from "@/components/common";
import { cn } from "@/components/ui/utils";

const EXPECTED_VARIANTS: readonly TTextVariant[] = [
  "display",
  "h1",
  "h2",
  "h3",
  "subheading",
  "body-lg",
  "body",
  "subtext",
  "caption",
  "overline",
] as const;

describe("Typography Tokens Governance (typography.css <-> globals.css <-> cn())", () => {
  const typographyCssPath = path.resolve(process.cwd(), "src/styles/typography.css");
  const globalsCssPath = path.resolve(process.cwd(), "src/app/globals.css");

  const typographyCss = fs.readFileSync(typographyCssPath, "utf-8");
  const globalsCss = fs.readFileSync(globalsCssPath, "utf-8");

  it("should declare --typo-<variant>-size and --typo-<variant>-leading for all 10 variants in typography.css", () => {
    for (const variant of EXPECTED_VARIANTS) {
      expect(typographyCss).toMatch(new RegExp(`--typo-${variant}-size:\\s*[^;]+;`));
      expect(typographyCss).toMatch(new RegExp(`--typo-${variant}-leading:\\s*[^;]+;`));
    }

    expect(typographyCss).toContain("@media (min-width: 768px)");
  });

  it("should import typography.css and map all 10 --text-typo-<variant> tokens in globals.css @theme inline", () => {
    expect(globalsCss).toContain('@import "../styles/typography.css";');

    for (const variant of EXPECTED_VARIANTS) {
      expect(globalsCss).toContain(`--text-typo-${variant}: var(--typo-${variant}-size);`);
      expect(globalsCss).toContain(
        `--text-typo-${variant}--line-height: var(--typo-${variant}-leading);`,
      );
    }
  });

  it("should preserve text-typo-<variant> alongside text color/alignment classes in cn() and allow font-size overrides", () => {
    for (const variant of EXPECTED_VARIANTS) {
      const mergedWithColor = cn(`text-typo-${variant}`, "text-muted-foreground", "text-center");
      expect(mergedWithColor).toContain(`text-typo-${variant}`);
      expect(mergedWithColor).toContain("text-muted-foreground");
      expect(mergedWithColor).toContain("text-center");

      const overriddenSize = cn(`text-typo-${variant}`, "text-2xl");
      expect(overriddenSize).not.toContain(`text-typo-${variant}`);
      expect(overriddenSize).toContain("text-2xl");
    }
  });
});
