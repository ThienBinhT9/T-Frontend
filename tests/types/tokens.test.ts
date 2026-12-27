import { describe, it, expect } from "vitest";
import { DESIGN_TOKENS } from "@/types/styles";

describe("Design Tokens & Type Governance", () => {
  it("should have correct standard shadcn CSS variables mapped", () => {
    expect(DESIGN_TOKENS.SHADCN.PRIMARY).toBe("var(--primary)");
    expect(DESIGN_TOKENS.SHADCN.BACKGROUND).toBe("var(--background)");
    expect(DESIGN_TOKENS.SHADCN.CARD).toBe("var(--card)");
    expect(DESIGN_TOKENS.SHADCN.RING).toBe("var(--ring)");
    expect(DESIGN_TOKENS.SHADCN.BORDER).toBe("var(--border)");
  });

  it("should have correct Trendify brand aliases mapped", () => {
    expect(DESIGN_TOKENS.BRAND.DEFAULT).toBe("var(--brand-default)");
    expect(DESIGN_TOKENS.BRAND.HOVER).toBe("var(--brand-hover)");
    expect(DESIGN_TOKENS.BRAND.ACTIVE).toBe("var(--brand-active)");
    expect(DESIGN_TOKENS.BRAND.PASTEL).toBe("var(--brand-pastel)");
  });

  it("should have correct surface and border tokens", () => {
    expect(DESIGN_TOKENS.SURFACE.CANVAS).toBe("var(--surface-canvas)");
    expect(DESIGN_TOKENS.SURFACE.CARD).toBe("var(--surface-card)");
    expect(DESIGN_TOKENS.BORDER.DEFAULT).toBe("var(--border-default)");
    expect(DESIGN_TOKENS.BORDER.BRAND).toBe("var(--border-brand)");
    expect(DESIGN_TOKENS.RING.BRAND).toBe("var(--ring-brand)");
  });
});
