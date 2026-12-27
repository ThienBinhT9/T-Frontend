import { createAppStore } from "./createStore";

export type TPendingAuthAction = () => void;

export interface ISystemStore {
  isAuthDialogOpen: boolean;
  pendingAuthAction: TPendingAuthAction | null;
  openAuthDialog: (pendingAction?: TPendingAuthAction) => void;
  closeAuthDialog: () => void;
}

export const useSystemStore = createAppStore<ISystemStore>(
  {
    name: "system",
    resetOnLogout: true,
  },
  (set, get) => ({
    isAuthDialogOpen: false,
    pendingAuthAction: null,

    openAuthDialog: (pendingAction) => {
      const nextAction = pendingAction ?? null;
      const current = get();
      if (current.isAuthDialogOpen && current.pendingAuthAction === nextAction) return;

      set(
        { isAuthDialogOpen: true, pendingAuthAction: nextAction },
        false,
        "system/openAuthDialog",
      );
    },

    closeAuthDialog: () => {
      const current = get();
      if (!current.isAuthDialogOpen && current.pendingAuthAction === null) return;

      set(
        { isAuthDialogOpen: false, pendingAuthAction: null },
        false,
        "system/closeAuthDialog",
      );
    },
  }),
);
