"use client";

import { useSystemStore } from "@/store";
import { useCurrentUser } from "./useCurrentUser";

export function useRequireAuth() {
  const { isAuthenticated } = useCurrentUser();
  const openAuthDialog = useSystemStore((s) => s.openAuthDialog);

  return (onAuthenticated?: () => void): boolean => {
    if (isAuthenticated) {
      onAuthenticated?.();
      return true;
    }

    openAuthDialog(onAuthenticated);
    return false;
  };
}
