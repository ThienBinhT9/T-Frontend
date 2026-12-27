import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BREAKPOINTS } from "@/constants/breakpoints";

describe("Breakpoint Tokens Governance (CSS @theme <-> TS BREAKPOINTS)", () => {
  it("should keep @theme --breakpoint-* in globals.css 100% synced with BREAKPOINTS", () => {
    const globalsCssPath = path.resolve(process.cwd(), "src/app/globals.css");
    const cssContent = fs.readFileSync(globalsCssPath, "utf-8");

    expect(cssContent).toContain("--breakpoint-*: initial;");

    const cssBreakpoints: Record<string, number> = {};
    const regex = /--breakpoint-([a-z0-9]+):\s*(\d+)px;/g;

    for (const match of cssContent.matchAll(regex)) {
      const [, name, pxValue] = match;
      cssBreakpoints[name] = Number(pxValue);
    }

    const expectedTsBreakpoints = Object.fromEntries(
      Object.entries(BREAKPOINTS).filter(([key]) => key !== "xs"),
    );

    expect(cssBreakpoints).toEqual(expectedTsBreakpoints);
  });
});
