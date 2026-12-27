import {
  BREAKPOINT_ORDER_DESC,
  BREAKPOINT_THRESHOLDS,
  BREAKPOINTS,
  DEFAULT_SERVER_BREAKPOINT,
  TBreakpoint,
  TBreakpointThreshold,
} from "@/constants/breakpoints";

export interface IBreakpointState {
  breakpoint: TBreakpoint;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isUp: (target: TBreakpoint) => boolean;
  isDown: (target: TBreakpointThreshold) => boolean;
  isBetween: (min: TBreakpoint, max: TBreakpointThreshold) => boolean;
}

export type TBreakpointSelector<TSelected> = (state: IBreakpointState) => TSelected;

function buildBreakpointState(active: TBreakpoint): IBreakpointState {
  const activeMinWidth = BREAKPOINTS[active];

  return Object.freeze({
    breakpoint: active,
    isMobile: activeMinWidth < BREAKPOINTS.md,
    isTablet: activeMinWidth >= BREAKPOINTS.md && activeMinWidth < BREAKPOINTS.lg,
    isDesktop: activeMinWidth >= BREAKPOINTS.lg,
    isUp: (target: TBreakpoint) => activeMinWidth >= BREAKPOINTS[target],
    isDown: (target: TBreakpointThreshold) => activeMinWidth < BREAKPOINTS[target],
    isBetween: (min: TBreakpoint, max: TBreakpointThreshold) =>
      activeMinWidth >= BREAKPOINTS[min] && activeMinWidth < BREAKPOINTS[max],
  });
}

const BREAKPOINT_STATE_MAP = Object.fromEntries(
  (Object.keys(BREAKPOINTS) as TBreakpoint[]).map((bp) => [bp, buildBreakpointState(bp)]),
) as Record<TBreakpoint, IBreakpointState>;

export function getBreakpointState(breakpoint: TBreakpoint): IBreakpointState {
  return BREAKPOINT_STATE_MAP[breakpoint];
}

export function getMediaQueryForBreakpoint(breakpoint: TBreakpointThreshold): string {
  return `(min-width: ${BREAKPOINTS[breakpoint]}px)`;
}

export function resolveActiveBreakpoint(): TBreakpoint {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return DEFAULT_SERVER_BREAKPOINT;
  }

  for (const bp of BREAKPOINT_THRESHOLDS) {
    if (window.matchMedia(getMediaQueryForBreakpoint(bp)).matches) {
      return bp;
    }
  }

  return "xs";
}

export type TResponsiveValueMap<TValue> = {
  xs: TValue;
} & Partial<Record<TBreakpointThreshold, TValue>>;

export function resolveResponsiveValue<TValue>(
  active: TBreakpoint,
  map: TResponsiveValueMap<TValue>,
): TValue {
  const activeMinWidth = BREAKPOINTS[active];

  for (const bp of BREAKPOINT_ORDER_DESC) {
    if (BREAKPOINTS[bp] <= activeMinWidth && map[bp] !== undefined) {
      return map[bp] as TValue;
    }
  }

  return map.xs;
}
