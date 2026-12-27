export const BREAKPOINTS = { xs: 0, sm: 640, md: 768, lg: 1024, xl: 1280, "2xl": 1536 } as const;

export type TBreakpoint = keyof typeof BREAKPOINTS;
export type TBreakpointThreshold = Exclude<TBreakpoint, "xs">;

export const BREAKPOINT_ORDER_DESC = (Object.keys(BREAKPOINTS) as TBreakpoint[]).sort(
  (a, b) => BREAKPOINTS[b] - BREAKPOINTS[a],
);

export const BREAKPOINT_THRESHOLDS = BREAKPOINT_ORDER_DESC.filter(
  (key): key is TBreakpointThreshold => key !== "xs",
);

export const DEFAULT_SERVER_BREAKPOINT: TBreakpoint = "lg";
