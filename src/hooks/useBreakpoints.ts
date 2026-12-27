"use client";

import { useSyncExternalStore } from "react";
import {
  BREAKPOINT_THRESHOLDS,
  DEFAULT_SERVER_BREAKPOINT,
  type TBreakpoint,
} from "@/constants/breakpoints";
import {
  getBreakpointState,
  getMediaQueryForBreakpoint,
  type IBreakpointState,
  resolveActiveBreakpoint,
  resolveResponsiveValue,
  type TBreakpointSelector,
  TResponsiveValueMap,
} from "@/utils/breakpoints";

let currentBreakpoint: TBreakpoint = DEFAULT_SERVER_BREAKPOINT;
let isInitialized = false;
let cleanupMediaListeners: (() => void) | null = null;
const listeners = new Set<() => void>();

function notifyBreakpointChange() {
  const nextBreakpoint = resolveActiveBreakpoint();
  if (nextBreakpoint !== currentBreakpoint) {
    currentBreakpoint = nextBreakpoint;
    listeners.forEach((listener) => listener());
  }
}

function setupMediaListeners() {
  if (
    cleanupMediaListeners ||
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return;
  }

  currentBreakpoint = resolveActiveBreakpoint();
  isInitialized = true;

  const mediaQueryLists = BREAKPOINT_THRESHOLDS.map((bp) =>
    window.matchMedia(getMediaQueryForBreakpoint(bp)),
  );

  mediaQueryLists.forEach((mql) => {
    mql.addEventListener("change", notifyBreakpointChange);
  });

  cleanupMediaListeners = () => {
    mediaQueryLists.forEach((mql) => {
      mql.removeEventListener("change", notifyBreakpointChange);
    });
    cleanupMediaListeners = null;
    isInitialized = false;
  };
}

function subscribeBreakpoint(callback: () => void) {
  listeners.add(callback);
  setupMediaListeners();

  return () => {
    listeners.delete(callback);
    if (listeners.size === 0 && cleanupMediaListeners) {
      cleanupMediaListeners();
    }
  };
}

function getBreakpointSnapshot(): TBreakpoint {
  if (!isInitialized) {
    currentBreakpoint = resolveActiveBreakpoint();
  }
  return currentBreakpoint;
}

function getBreakpointServerSnapshot(): TBreakpoint {
  return DEFAULT_SERVER_BREAKPOINT;
}

export function useBreakpoint(): IBreakpointState;
export function useBreakpoint<TSelected>(selector: TBreakpointSelector<TSelected>): TSelected;
export function useBreakpoint<TSelected = IBreakpointState>(
  selector?: TBreakpointSelector<TSelected>,
): IBreakpointState | TSelected {
  const snapshot = useSyncExternalStore(
    subscribeBreakpoint,
    () => {
      const state = getBreakpointState(getBreakpointSnapshot());
      return selector ? selector(state) : state;
    },
    () => {
      const serverState = getBreakpointState(getBreakpointServerSnapshot());
      return selector ? selector(serverState) : serverState;
    },
  );

  return snapshot;
}

export function useResponsiveValue<TValue>(map: TResponsiveValueMap<TValue>): TValue {
  return useBreakpoint((state) => resolveResponsiveValue(state.breakpoint, map));
}
