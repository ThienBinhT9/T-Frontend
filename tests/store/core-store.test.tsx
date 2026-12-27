import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appConfig } from "@/config/app";
import { useStoreHydrated } from "@/hooks/useStoreHydrated";
import {
  createAppStore,
  createPersistedStore,
  registerSessionReset,
  resetAllSessionStores,
  useShallow,
} from "@/store";

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();

  return {
    get length() {
      return map.size;
    },
    clear: () => {
      map.clear();
    },
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe("Store / Core Store Engine", () => {
  let localStorageMock: Storage;
  let sessionStorageMock: Storage;

  beforeEach(() => {
    localStorageMock = createMemoryStorage();
    sessionStorageMock = createMemoryStorage();
    vi.stubGlobal("window", {
      localStorage: localStorageMock,
      sessionStorage: sessionStorageMock,
    });
  });

  afterEach(() => {
    resetAllSessionStores();
    vi.unstubAllGlobals();
  });

  describe("registry (Map-based HMR-safe registerSessionReset & resetAllSessionStores)", () => {
    it("should invoke all registered reset callbacks, overwrite duplicates by name (HMR-safe), and safely unsubscribe", () => {
      const staleResetA = vi.fn();
      const freshResetA = vi.fn();
      const resetB = vi.fn();

      const unsubStaleA = registerSessionReset("hmr-store-a", staleResetA);
      const unsubFreshA = registerSessionReset("hmr-store-a", freshResetA);
      const unsubB = registerSessionReset("hmr-store-b", resetB);

      // Calling old HMR cleanup must NOT remove the newer registration
      unsubStaleA();

      resetAllSessionStores();
      expect(staleResetA).not.toHaveBeenCalled();
      expect(freshResetA).toHaveBeenCalledTimes(1);
      expect(resetB).toHaveBeenCalledTimes(1);

      unsubFreshA();
      resetAllSessionStores();
      expect(freshResetA).toHaveBeenCalledTimes(1);
      expect(resetB).toHaveBeenCalledTimes(2);

      unsubB();
    });
  });

  describe("createAppStore", () => {
    it("should reset state to initialState on logout by default while preserving action functions", () => {
      interface IDraftStore {
        text: string;
        count: number;
        setText: (text: string) => void;
        increment: () => void;
      }

      const useDraftStore = createAppStore<IDraftStore>({ name: "test-draft" }, (set) => ({
        text: "",
        count: 0,
        setText: (text) => set({ text }, false, "test-draft/setText"),
        increment: () => set((state) => ({ count: state.count + 1 }), false, "test-draft/inc"),
      }));

      useDraftStore.getState().setText("Bài viết đang gõ dở");
      useDraftStore.getState().increment();
      expect(useDraftStore.getState().text).toBe("Bài viết đang gõ dở");
      expect(useDraftStore.getState().count).toBe(1);

      resetAllSessionStores();

      expect(useDraftStore.getState().text).toBe("");
      expect(useDraftStore.getState().count).toBe(0);

      // Action functions must still work cleanly after replace-reset
      useDraftStore.getState().setText("Nháp mới sau đăng nhập lại");
      expect(useDraftStore.getState().text).toBe("Nháp mới sau đăng nhập lại");
    });

    it("should NOT reset state when resetOnLogout is explicitly false", () => {
      interface IPrefsStore {
        isMuted: boolean;
        toggleMute: () => void;
      }

      const usePrefsStore = createAppStore<IPrefsStore>(
        { name: "test-prefs", resetOnLogout: false },
        (set) => ({
          isMuted: true,
          toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
        }),
      );

      usePrefsStore.getState().toggleMute();
      expect(usePrefsStore.getState().isMuted).toBe(false);

      resetAllSessionStores();

      expect(usePrefsStore.getState().isMuted).toBe(false);
    });
  });

  describe("createPersistedStore", () => {
    it("should namespace key with appName, skip initial SSR hydration, rehydrate on demand, and wipe storage on reset", async () => {
      const storageKey = `${appConfig.appName}:test-checkout`;

      localStorageMock.setItem(
        storageKey,
        JSON.stringify({ state: { selectedIds: ["item-1", "item-2"] }, version: 1 }),
      );

      interface ICheckoutStore {
        selectedIds: string[];
        volatileFlag: boolean;
        setSelectedIds: (ids: string[]) => void;
      }

      const useCheckoutStore = createPersistedStore<
        ICheckoutStore,
        Pick<ICheckoutStore, "selectedIds">
      >(
        {
          name: "test-checkout",
          version: 1,
          partialize: (state) => ({ selectedIds: state.selectedIds }),
        },
        (set) => ({
          selectedIds: [],
          volatileFlag: false,
          setSelectedIds: (selectedIds) => set({ selectedIds }),
        }),
      );

      expect(useCheckoutStore.persist.hasHydrated()).toBe(false);
      expect(useCheckoutStore.getState().selectedIds).toEqual([]);

      await useCheckoutStore.persist.rehydrate();
      expect(useCheckoutStore.persist.hasHydrated()).toBe(true);
      expect(useCheckoutStore.getState().selectedIds).toEqual(["item-1", "item-2"]);

      // Updating persists only partialized keys
      useCheckoutStore.getState().setSelectedIds(["item-3"]);
      const rawSaved = localStorageMock.getItem(storageKey);
      expect(rawSaved).toContain("item-3");
      expect(rawSaved).not.toContain("volatileFlag");

      // Session reset clears both RAM and Web Storage
      resetAllSessionStores();
      expect(useCheckoutStore.getState().selectedIds).toEqual([]);
      expect(localStorageMock.getItem(storageKey)).toBeNull();
    });

    it("should self-heal corrupted JSON in storage and finish hydration cleanly without hanging UI", async () => {
      const storageKey = `${appConfig.appName}:test-corrupted-json`;
      localStorageMock.setItem(storageKey, "{corrupted-json-payload");

      const useCorruptedStore = createPersistedStore<{ draft: string }>(
        { name: "test-corrupted-json", version: 1 },
        () => ({ draft: "safe-default" }),
      );

      await useCorruptedStore.persist.rehydrate();

      // Broken key is wiped automatically and Zustand finishes hydration cleanly
      expect(useCorruptedStore.persist.hasHydrated()).toBe(true);
      expect(useCorruptedStore.getState().draft).toBe("safe-default");
      expect(localStorageMock.getItem(storageKey)).toBeNull();
    });

    it("should prevent Logout vs Async Hydration race condition (stale User A data must NEVER overwrite RAM after logout)", async () => {
      const storageKey = `${appConfig.appName}:test-logout-race`;
      localStorageMock.setItem(
        storageKey,
        JSON.stringify({ state: { oldSecret: "User A private draft" }, version: 1 }),
      );

      let resolveSlowMigrate!: (val: { draft: string }) => void;

      const useRaceStore = createPersistedStore<{ draft: string }, { draft: string }>(
        {
          name: "test-logout-race",
          version: 2,
          partialize: (s) => ({ draft: s.draft }),
          migrate: () =>
            new Promise<{ draft: string }>((resolve) => {
              resolveSlowMigrate = resolve;
            }),
        },
        () => ({ draft: "" }),
      );

      // 1. Start slow async hydration
      const hydratePromise = useRaceStore.persist.rehydrate();

      // 2. Logout triggers BEFORE slow hydration resolves
      resetAllSessionStores();
      expect(useRaceStore.getState().draft).toBe("");
      expect(localStorageMock.getItem(storageKey)).toBeNull();

      // 3. Stale async migration resolves later -> discarded natively by Zustand 5.1 hydrationVersion!
      resolveSlowMigrate({ draft: "User A private draft" });
      await hydratePromise;

      expect(useRaceStore.getState().draft).toBe("");
      expect(localStorageMock.getItem(storageKey)).toBeNull();
    });

    it("should support sessionStorage and version migration cleanly", async () => {
      const storageKey = `${appConfig.appName}:test-session-draft`;
      sessionStorageMock.setItem(
        storageKey,
        JSON.stringify({ state: { oldText: "V1 draft" }, version: 1 }),
      );

      interface IMigratedDraftStore {
        content: string;
        setContent: (content: string) => void;
      }

      const useMigratedDraftStore = createPersistedStore<
        IMigratedDraftStore,
        Pick<IMigratedDraftStore, "content">
      >(
        {
          name: "test-session-draft",
          version: 2,
          storage: "session",
          partialize: (state) => ({ content: state.content }),
          migrate: (persistedState, version) => {
            if (version === 1 && persistedState && typeof persistedState === "object") {
              const legacy = persistedState as { oldText?: string };
              return { content: legacy.oldText ?? "" };
            }
            return { content: "" };
          },
        },
        (set) => ({
          content: "",
          setContent: (content) => set({ content }),
        }),
      );

      await useMigratedDraftStore.persist.rehydrate();
      expect(useMigratedDraftStore.getState().content).toBe("V1 draft");
    });

    it("should degrade gracefully without crashing when window is undefined or storage throws QuotaExceededError", async () => {
      vi.unstubAllGlobals();

      interface ISafeStore {
        value: string;
        setValue: (value: string) => void;
      }

      const useSafeStore = createPersistedStore<ISafeStore>(
        { name: "test-ssr-safe", version: 1 },
        (set) => ({
          value: "init",
          setValue: (value) => set({ value }),
        }),
      );

      await expect(Promise.resolve(useSafeStore.persist.rehydrate())).resolves.toBeUndefined();
      expect(() => useSafeStore.getState().setValue("updated-on-server")).not.toThrow();

      // Simulate Safari Private Mode / QuotaExceededError throwing on every storage call
      const throwingStorage: Storage = {
        length: 0,
        clear: () => {
          throw new Error("SecurityError");
        },
        getItem: () => {
          throw new Error("SecurityError");
        },
        key: () => null,
        removeItem: () => {
          throw new Error("SecurityError");
        },
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      };

      vi.stubGlobal("window", { localStorage: throwingStorage, sessionStorage: throwingStorage });
      expect(() => useSafeStore.getState().setValue("after-quota-error")).not.toThrow();
      expect(() => resetAllSessionStores()).not.toThrow();
      expect(useSafeStore.getState().value).toBe("init");
    });

    it("should preserve persisted state on resetAllSessionStores when resetOnLogout is false", async () => {
      const storageKey = `${appConfig.appName}:test-device-sound`;
      interface ISoundStore {
        muted: boolean;
        setMuted: (muted: boolean) => void;
      }

      const useSoundStore = createPersistedStore<ISoundStore, Pick<ISoundStore, "muted">>(
        {
          name: "test-device-sound",
          version: 1,
          resetOnLogout: false,
          partialize: (state) => ({ muted: state.muted }),
        },
        (set) => ({
          muted: true,
          setMuted: (muted) => set({ muted }),
        }),
      );

      await useSoundStore.persist.rehydrate();
      useSoundStore.getState().setMuted(false);

      resetAllSessionStores();

      expect(useSoundStore.getState().muted).toBe(false);
      expect(localStorageMock.getItem(storageKey)).toContain('"muted":false');
    });
  });

  describe("useStoreHydrated & useShallow", () => {
    it("should always render hydrated=false during SSR renderToString to prevent hydration mismatch", () => {
      const useSsrPersisted = createPersistedStore<{ label: string }>(
        { name: "test-ssr-hook", version: 1 },
        () => ({ label: "server-default" }),
      );

      function ProbeComponent() {
        const hydrated = useStoreHydrated(useSsrPersisted);
        const label = useSsrPersisted((state) => state.label);
        return (
          <div data-hydrated={String(hydrated)} data-label={label}>
            {hydrated ? "ready" : "ssr-fallback"}
          </div>
        );
      }

      const html = renderToString(<ProbeComponent />);
      expect(html).toContain('data-hydrated="false"');
      expect(html).toContain('data-label="server-default"');
      expect(html).toContain("ssr-fallback");
    });

    it("should re-export useShallow from @/store", () => {
      expect(typeof useShallow).toBe("function");
    });
  });
});
