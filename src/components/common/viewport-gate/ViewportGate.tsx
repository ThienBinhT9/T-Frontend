"use client";

import { TBreakpoint, TBreakpointThreshold } from "@/constants/breakpoints";
import { useBreakpoint } from "@/hooks/useBreakpoints";
import { IBreakpointState } from "@/utils/breakpoints";
import { ReactNode } from "react";

interface IViewportGateBaseProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export type TDeviceTier = "mobile" | "tablet" | "desktop";

type TViewportGateRuleProps =
  | { only: TDeviceTier | TBreakpoint; up?: never; down?: never; between?: never }
  | { up: TBreakpoint; only?: never; down?: never; between?: never }
  | { down: TBreakpointThreshold; only?: never; up?: never; between?: never }
  | {
      between: readonly [TBreakpoint, TBreakpointThreshold];
      only?: never;
      up?: never;
      down?: never;
    };

export type TViewportGateProps = IViewportGateBaseProps & TViewportGateRuleProps;

function evaluateViewportRule(state: IBreakpointState, props: TViewportGateRuleProps): boolean {
  if (props.only !== undefined) {
    if (props.only === "mobile") return state.isMobile;
    if (props.only === "tablet") return state.isTablet;
    if (props.only === "desktop") return state.isDesktop;

    return state.breakpoint === props.only;
  }

  if (props.up !== undefined) {
    return state.isUp(props.up);
  }

  if (props.down !== undefined) {
    return state.isDown(props.down);
  }

  return state.isBetween(props.between[0], props.between[1]);
}

export function ViewportGate(props: TViewportGateProps) {
  const isMatched = useBreakpoint((state) => evaluateViewportRule(state, props));

  return <>{isMatched ? props.children : (props.fallback ?? null)}</>;
}
