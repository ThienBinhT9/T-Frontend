import { afterEach, describe, expect, it, vi } from "vitest";
import { resetAllSessionStores, useSystemStore } from "@/store";

describe("Store / System Store", () => {
  afterEach(() => {
    resetAllSessionStores();
  });

  it("should initialize with isAuthDialogOpen = false and pendingAuthAction = null", () => {
    expect(useSystemStore.getState().isAuthDialogOpen).toBe(false);
    expect(useSystemStore.getState().pendingAuthAction).toBeNull();
  });

  it("should open and close auth dialog and manage pendingAuthAction", () => {
    const callback = vi.fn();
    useSystemStore.getState().openAuthDialog(callback);
    expect(useSystemStore.getState().isAuthDialogOpen).toBe(true);
    expect(useSystemStore.getState().pendingAuthAction).toBe(callback);

    useSystemStore.getState().closeAuthDialog();
    expect(useSystemStore.getState().isAuthDialogOpen).toBe(false);
    expect(useSystemStore.getState().pendingAuthAction).toBeNull();
  });

  it("should be idempotent and avoid redundant listener notifications", () => {
    const listener = vi.fn();
    const unsubscribe = useSystemStore.subscribe(listener);

    useSystemStore.getState().closeAuthDialog();
    expect(listener).not.toHaveBeenCalled();

    useSystemStore.getState().openAuthDialog();
    expect(listener).toHaveBeenCalledTimes(1);

    useSystemStore.getState().openAuthDialog();
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
  });

  it("should reset isAuthDialogOpen and pendingAuthAction when resetAllSessionStores is called", () => {
    useSystemStore.getState().openAuthDialog(() => undefined);
    expect(useSystemStore.getState().isAuthDialogOpen).toBe(true);
    expect(useSystemStore.getState().pendingAuthAction).toBeTypeOf("function");

    resetAllSessionStores();
    expect(useSystemStore.getState().isAuthDialogOpen).toBe(false);
    expect(useSystemStore.getState().pendingAuthAction).toBeNull();
  });
});
