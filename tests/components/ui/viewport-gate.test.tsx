import React from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TBreakpoint } from "@/constants/breakpoints";
import { getBreakpointState, type IBreakpointState } from "@/utils/breakpoints";

const { activeBp } = vi.hoisted(() => ({
  activeBp: { current: "lg" as TBreakpoint },
}));

vi.mock("@/hooks/useBreakpoints", () => ({
  useBreakpoint: (selector?: (state: IBreakpointState) => unknown) => {
    const state = getBreakpointState(activeBp.current);
    return selector ? selector(state) : state;
  },
}));

import { ViewportGate } from "@/components/common";

describe("Components / Common / ViewportGate", () => {
  beforeEach(() => {
    activeBp.current = "lg";
  });

  it("evaluates `only` prop for device tiers ('mobile', 'tablet', 'desktop') and exact breakpoints", () => {
    activeBp.current = "sm";
    expect(
      renderToString(
        <ViewportGate only="mobile" fallback={<span>DesktopFallback</span>}>
          <span>MobileSheet</span>
        </ViewportGate>,
      ),
    ).toContain("MobileSheet");

    activeBp.current = "md";
    expect(
      renderToString(
        <ViewportGate only="mobile" fallback={<span>DesktopFallback</span>}>
          <span>MobileSheet</span>
        </ViewportGate>,
      ),
    ).toContain("DesktopFallback");
    expect(
      renderToString(
        <ViewportGate only="tablet">
          <span>TabletRail</span>
        </ViewportGate>,
      ),
    ).toContain("TabletRail");

    activeBp.current = "xl";
    expect(
      renderToString(
        <ViewportGate only="desktop">
          <span>DesktopSidebar</span>
        </ViewportGate>,
      ),
    ).toContain("DesktopSidebar");
    expect(
      renderToString(
        <ViewportGate only="xl">
          <span>ExactXl</span>
        </ViewportGate>,
      ),
    ).toContain("ExactXl");
  });

  it("evaluates `up`, `down`, and `between` rules and renders empty when unmatched without fallback", () => {
    // 1. up="xl"
    activeBp.current = "lg";
    expect(
      renderToString(
        <ViewportGate up="xl">
          <span>SuggestedSellers</span>
        </ViewportGate>,
      ),
    ).toBe("");

    activeBp.current = "xl";
    expect(
      renderToString(
        <ViewportGate up="xl">
          <span>SuggestedSellers</span>
        </ViewportGate>,
      ),
    ).toContain("SuggestedSellers");

    // 2. down="md" (< 768px)
    activeBp.current = "sm";
    expect(
      renderToString(
        <ViewportGate down="md">
          <span>BottomTabBar</span>
        </ViewportGate>,
      ),
    ).toContain("BottomTabBar");

    activeBp.current = "md";
    expect(
      renderToString(
        <ViewportGate down="md">
          <span>BottomTabBar</span>
        </ViewportGate>,
      ),
    ).toBe("");

    // 3. between={["md", "xl"]} (md & lg match, xl does not)
    activeBp.current = "lg";
    expect(
      renderToString(
        <ViewportGate between={["md", "xl"]}>
          <span>CompactDesktop</span>
        </ViewportGate>,
      ),
    ).toContain("CompactDesktop");

    activeBp.current = "xl";
    expect(
      renderToString(
        <ViewportGate between={["md", "xl"]}>
          <span>CompactDesktop</span>
        </ViewportGate>,
      ),
    ).toBe("");
  });
});
