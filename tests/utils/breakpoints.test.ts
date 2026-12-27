import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BREAKPOINT_ORDER_DESC,
  BREAKPOINTS,
  BREAKPOINT_THRESHOLDS,
  DEFAULT_SERVER_BREAKPOINT,
  type TBreakpoint,
} from "@/constants/breakpoints";
import {
  getBreakpointState,
  getMediaQueryForBreakpoint,
  resolveActiveBreakpoint,
  resolveResponsiveValue,
} from "@/utils/breakpoints";

function mockViewportWidth(width: number) {
  vi.stubGlobal("window", {
    matchMedia: vi.fn((query: string) => {
      const match = query.match(/min-width:\s*(\d+)px/);
      const minWidth = match ? Number(match[1]) : 0;
      return {
        matches: width >= minWidth,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      };
    }),
  });
}

describe("Utils / Breakpoints", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should match Tailwind CSS v4 canonical breakpoint pixel thresholds", () => {
    expect(BREAKPOINTS).toEqual({
      xs: 0,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      "2xl": 1536,
    });
    expect(BREAKPOINT_THRESHOLDS).toEqual(["2xl", "xl", "lg", "md", "sm"]);
    expect(DEFAULT_SERVER_BREAKPOINT).toBe("lg");
    expect(getMediaQueryForBreakpoint("md")).toBe("(min-width: 768px)");
  });

  it("should return frozen, referentially stable state objects for each breakpoint", () => {
    const allBreakpoints: TBreakpoint[] = ["xs", "sm", "md", "lg", "xl", "2xl"];

    for (const bp of allBreakpoints) {
      const first = getBreakpointState(bp);
      const second = getBreakpointState(bp);
      expect(first).toBe(second);
      expect(Object.isFrozen(first)).toBe(true);
    }
  });

  it("should accurately compute device tiers (isMobile, isTablet, isDesktop) and boundary helpers", () => {
    const xs = getBreakpointState("xs");
    expect(xs.isMobile).toBe(true);
    expect(xs.isTablet).toBe(false);
    expect(xs.isDesktop).toBe(false);
    expect(xs.isDown("sm")).toBe(true);
    expect(xs.isUp("sm")).toBe(false);

    const sm = getBreakpointState("sm");
    expect(sm.isMobile).toBe(true);
    expect(sm.isTablet).toBe(false);
    expect(sm.isDesktop).toBe(false);
    expect(sm.isUp("sm")).toBe(true);
    expect(sm.isDown("md")).toBe(true);
    expect(sm.isBetween("sm", "md")).toBe(true);

    const md = getBreakpointState("md");
    expect(md.isMobile).toBe(false);
    expect(md.isTablet).toBe(true);
    expect(md.isDesktop).toBe(false);
    expect(md.isUp("md")).toBe(true);
    expect(md.isDown("md")).toBe(false);
    expect(md.isDown("lg")).toBe(true);
    expect(md.isBetween("md", "lg")).toBe(true);

    const lg = getBreakpointState("lg");
    expect(lg.isMobile).toBe(false);
    expect(lg.isTablet).toBe(false);
    expect(lg.isDesktop).toBe(true);
    expect(lg.isUp("lg")).toBe(true);
    expect(lg.isBetween("lg", "xl")).toBe(true);

    const xl = getBreakpointState("xl");
    expect(xl.isDesktop).toBe(true);
    expect(xl.isUp("xl")).toBe(true);
    expect(xl.isDown("2xl")).toBe(true);

    const xxl = getBreakpointState("2xl");
    expect(xxl.isDesktop).toBe(true);
    expect(xxl.isUp("2xl")).toBe(true);
    expect(xxl.isDown("2xl")).toBe(false);
  });

  it("should resolve active breakpoint safely on SSR and across client viewport widths", () => {
    // SSR (no window)
    vi.stubGlobal("window", undefined);
    expect(resolveActiveBreakpoint()).toBe("lg");

    // Client viewport checks (including exact boundaries)
    mockViewportWidth(375);
    expect(resolveActiveBreakpoint()).toBe("xs");

    mockViewportWidth(639);
    expect(resolveActiveBreakpoint()).toBe("xs");

    mockViewportWidth(640);
    expect(resolveActiveBreakpoint()).toBe("sm");

    mockViewportWidth(767);
    expect(resolveActiveBreakpoint()).toBe("sm");

    mockViewportWidth(768);
    expect(resolveActiveBreakpoint()).toBe("md");

    mockViewportWidth(1023);
    expect(resolveActiveBreakpoint()).toBe("md");

    mockViewportWidth(1024);
    expect(resolveActiveBreakpoint()).toBe("lg");

    mockViewportWidth(1280);
    expect(resolveActiveBreakpoint()).toBe("xl");

    mockViewportWidth(1536);
    expect(resolveActiveBreakpoint()).toBe("2xl");
  });

  it("should cascade Mobile-First values via resolveResponsiveValue (including falsy values 0 and false)", () => {
    expect(BREAKPOINT_ORDER_DESC).toEqual(["2xl", "xl", "lg", "md", "sm", "xs"]);

    const columnsMap = { xs: 2, md: 3, xl: 4, "2xl": 6 };
    expect(resolveResponsiveValue("xs", columnsMap)).toBe(2);
    expect(resolveResponsiveValue("sm", columnsMap)).toBe(2); // inherits from xs
    expect(resolveResponsiveValue("md", columnsMap)).toBe(3);
    expect(resolveResponsiveValue("lg", columnsMap)).toBe(3); // inherits from md
    expect(resolveResponsiveValue("xl", columnsMap)).toBe(4);
    expect(resolveResponsiveValue("2xl", columnsMap)).toBe(6);

    // Ensure falsy values (0, false, "") are NOT skipped as undefined
    const zeroGapMap = { xs: 16, md: 0, xl: 24 };
    expect(resolveResponsiveValue("lg", zeroGapMap)).toBe(0);

    const booleanMap = { xs: true, lg: false };
    expect(resolveResponsiveValue("sm", booleanMap)).toBe(true);
    expect(resolveResponsiveValue("xl", booleanMap)).toBe(false);
  });
});
