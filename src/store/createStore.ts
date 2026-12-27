import { create, type StateCreator, type StoreApi, type UseBoundStore } from "zustand";
import { createJSONStorage, devtools, persist, type StateStorage } from "zustand/middleware";
import { appConfig } from "@/config/app";

export type TPersistStorageType = "local" | "session";

export interface IAppStoreOptions {
  name: string;
  resetOnLogout?: boolean;
}

export interface IPersistedStoreOptions<
  TStore extends object,
  TPersisted = TStore,
> extends IAppStoreOptions {
  version: number;
  storage?: TPersistStorageType;
  partialize?: (state: TStore) => TPersisted;
  migrate?: (persistedState: unknown, version: number) => TPersisted | Promise<TPersisted>;
}

const sessionResetters = new Map<string, () => void>();

export function registerSessionReset(name: string, resetFn: () => void): () => void {
  sessionResetters.set(name, resetFn);
  return () => {
    if (sessionResetters.get(name) === resetFn) sessionResetters.delete(name);
  };
}

export function resetAllSessionStores(): void {
  sessionResetters.forEach((reset) => reset());
}

function createSafeWebStorage(type: TPersistStorageType): StateStorage {
  const getStorage = () =>
    typeof window === "undefined"
      ? undefined
      : type === "session"
        ? window.sessionStorage
        : window.localStorage;

  return {
    getItem: (key) => {
      try {
        const raw = getStorage()?.getItem(key) ?? null;
        if (raw) JSON.parse(raw);
        return raw;
      } catch {
        try {
          getStorage()?.removeItem(key);
        } catch {
          // Bỏ qua nếu trình duyệt chặn luôn quyền xóa Storage
        }
        return null;
      }
    },
    setItem: (key, value) => {
      try {
        getStorage()?.setItem(key, value);
      } catch {
        // Fallback an toàn khi đầy bộ nhớ (QuotaExceededError) hoặc Safari Private Mode
      }
    },
    removeItem: (key) => {
      try {
        getStorage()?.removeItem(key);
      } catch {
        // Fallback an toàn khi trình duyệt chặn quyền xóa Storage
      }
    },
  };
}

export function createAppStore<TStore extends object>(
  options: IAppStoreOptions,
  initializer: StateCreator<TStore, [["zustand/devtools", never]], []>,
): UseBoundStore<StoreApi<TStore>> {
  const { name, resetOnLogout = true } = options;

  const store = create<TStore>()(
    devtools(initializer, {
      name: `${appConfig.appName}/${name}`,
      enabled: appConfig.env === "development",
    }),
  );

  if (resetOnLogout) {
    registerSessionReset(name, () => store.setState(store.getInitialState(), true));
  }

  return store;
}

export function createPersistedStore<TStore extends object, TPersisted = TStore>(
  options: IPersistedStoreOptions<TStore, TPersisted>,
  initializer: StateCreator<
    TStore,
    [["zustand/devtools", never], ["zustand/persist", unknown]],
    []
  >,
) {
  const { name, version, storage = "local", resetOnLogout = true, migrate, partialize } = options;

  const store = create<TStore>()(
    devtools(
      persist(initializer, {
        name: `${appConfig.appName}:${name}`,
        version,
        skipHydration: true,
        storage: createJSONStorage<TPersisted>(() => createSafeWebStorage(storage)),
        ...(partialize ? { partialize } : {}),
        ...(migrate ? { migrate } : {}),
      }),
      {
        name: `${appConfig.appName}/${name}`,
        enabled: appConfig.env === "development",
      },
    ),
  );

  if (resetOnLogout) {
    registerSessionReset(name, () => {
      store.setState(store.getInitialState(), true);
      store.persist.clearStorage();
    });
  }

  return store;
}
