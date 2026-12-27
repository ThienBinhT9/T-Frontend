"use client";

import { useEffect, useSyncExternalStore } from "react";

export interface IPersistedStore {
  persist: {
    rehydrate: () => Promise<void> | void;
    hasHydrated: () => boolean;
    onFinishHydration: (callback: () => void) => () => void;
  };
}

export function useStoreHydrated(store: IPersistedStore): boolean {
  useEffect(() => {
    if (!store.persist.hasHydrated()) {
      void store.persist.rehydrate();
    }
  }, [store]);

  return useSyncExternalStore(
    (onStoreChange) => store.persist.onFinishHydration(onStoreChange),
    () => store.persist.hasHydrated(),
    () => false,
  );
}
