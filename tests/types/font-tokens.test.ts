import { describe, it, expect } from "vitest";
import { DESIGN_TOKENS } from "@/types/styles";
import { fontSans, fontHeading, fontMono, fontVariables } from "@/styles/fonts";

describe("Font Design Tokens & Font Adapter Hub", () => {
  it("should have correct font CSS variables mapped in DESIGN_TOKENS", () => {
    expect(DESIGN_TOKENS.FONTS.SANS).toBe("var(--font-sans)");
    expect(DESIGN_TOKENS.FONTS.HEADING).toBe("var(--font-heading)");
    expect(DESIGN_TOKENS.FONTS.MONO).toBe("var(--font-mono)");
  });

  it("should export font variables from @/styles/fonts", () => {
    expect(fontSans.variable).toBe("--font-sans");
    expect(fontHeading.variable).toBe("--font-heading");
    expect(fontMono.variable).toBe("--font-mono");
    expect(fontVariables).toContain("--font-sans");
    expect(fontVariables).toContain("--font-heading");
    expect(fontVariables).toContain("--font-mono");
  });
});
