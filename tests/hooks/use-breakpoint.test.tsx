import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const { useSyncExternalStoreSpy } = vi.hoisted(() => ({
  useSyncExternalStoreSpy: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useSyncExternalStore: (
      subscribe: (onStoreChange: () => void) => () => void,
      getSnapshot: () => unknown,
      getServerSnapshot?: () => unknown,
    ) => {
      useSyncExternalStoreSpy(subscribe, getSnapshot, getServerSnapshot);
      return actual.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    },
  };
});

import { useBreakpoint, useResponsiveValue } from "@/hooks/useBreakpoints";

function FullConsumer() {
  const state = useBreakpoint();
  return (
    <div
      data-bp={state.breakpoint}
      data-mobile={String(state.isMobile)}
      data-desktop={String(state.isDesktop)}
    />
  );
}

function SelectorConsumer() {
  const isMobile = useBreakpoint((s) => s.isMobile);
  return <span data-is-mobile={String(isMobile)} />;
}

function ResponsiveValueConsumer() {
  const cols = useResponsiveValue({ xs: 2, md: 3, xl: 5 });
  return <div data-cols={String(cols)} />;
}

describe("Hooks / useBreakpoint", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("should render SSR server snapshot ('lg' / desktop) cleanly without hydration mismatch", () => {
    const html = renderToString(<FullConsumer />);
    expect(html).toContain('data-bp="lg"');
    expect(html).toContain('data-mobile="false"');
    expect(html).toContain('data-desktop="true"');

    const selectorHtml = renderToString(<SelectorConsumer />);
    expect(selectorHtml).toContain('data-is-mobile="false"');

    // On SSR ('lg'), { xs: 2, md: 3, xl: 5 } cascades to md = 3
    const responsiveHtml = renderToString(<ResponsiveValueConsumer />);
    expect(responsiveHtml).toContain('data-cols="3"');
  });

  it("should deduplicate matchMedia listeners across multiple subscribers and notify only on threshold changes", () => {
    let viewportWidth = 1300;
    const changeHandlers = new Set<() => void>();
    const addListenerSpy = vi.fn((_event: string, cb: () => void) => {
      changeHandlers.add(cb);
    });
    const removeListenerSpy = vi.fn((_event: string, cb: () => void) => {
      changeHandlers.delete(cb);
    });

    vi.stubGlobal("window", {
      matchMedia: vi.fn((query: string) => {
        const match = query.match(/min-width:\s*(\d+)px/);
        const minWidth = match ? Number(match[1]) : 0;
        return {
          get matches() {
            return viewportWidth >= minWidth;
          },
          media: query,
          addEventListener: addListenerSpy,
          removeEventListener: removeListenerSpy,
        };
      }),
    });

    renderToString(<FullConsumer />);
    renderToString(<SelectorConsumer />);

    const [subscribeFull, getFullSnapshot] = useSyncExternalStoreSpy.mock.calls[0] as [
      (cb: () => void) => () => void,
      () => { breakpoint: string; isMobile: boolean },
    ];
    const [subscribeSelector, getSelectorSnapshot] = useSyncExternalStoreSpy.mock.calls[1] as [
      (cb: () => void) => () => void,
      () => boolean,
    ];

    const onFullChange = vi.fn();
    const onSelectorChange = vi.fn();

    // 1. Attach two subscribers -> singleton pool registers 5 threshold MQL listeners ONLY ONCE
    const unsub1 = subscribeFull(onFullChange);
    const unsub2 = subscribeSelector(onSelectorChange);

    expect(addListenerSpy).toHaveBeenCalledTimes(5);
    expect(getFullSnapshot().breakpoint).toBe("xl");
    expect(getSelectorSnapshot()).toBe(false);

    // 2. Resize within same 'xl' bucket (1300px -> 1400px) -> 0 store notifications
    viewportWidth = 1400;
    changeHandlers.forEach((cb) => cb());
    expect(onFullChange).not.toHaveBeenCalled();

    // 3. Cross threshold into mobile 'sm' (1400px -> 650px) -> notifies subscribers
    viewportWidth = 650;
    changeHandlers.forEach((cb) => cb());
    expect(onFullChange).toHaveBeenCalledTimes(1);
    expect(getFullSnapshot().breakpoint).toBe("sm");
    expect(getSelectorSnapshot()).toBe(true);

    // 4. Unsubscribe first consumer -> listeners remain active for second consumer
    unsub1();
    expect(removeListenerSpy).not.toHaveBeenCalled();

    // 5. Unsubscribe last consumer -> cleans up all 5 MQL listeners
    unsub2();
    expect(removeListenerSpy).toHaveBeenCalledTimes(5);
  });
});
