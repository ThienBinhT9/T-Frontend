"use client";

import { useAppRouter } from "@/hooks/useAppRouter";
import { useSystemStore } from "@/store";
import { clearSessionCookiesAction } from "../services/actions";
import { useAuthSession } from "./useAuthSession";

export function useAuthDialog() {
  const router = useAppRouter();
  const isOpen = useSystemStore((s) => s.isAuthDialogOpen);
  const closeAuthDialog = useSystemStore((s) => s.closeAuthDialog);
  const { currentUser, clearSessionState, handleLoginSuccess } = useAuthSession();

  const handleDismiss = async () => {
    if (!currentUser.isAuthenticated) {
      closeAuthDialog();
      return;
    }

    clearSessionState();
    await clearSessionCookiesAction().catch(() => {
      // Fallback an toàn khi mất mạng: proxy sẽ tự xóa cookie ở request kế tiếp
    });
    router.refresh();
  };

  return {
    isOpen,
    isSessionExpired: currentUser.isAuthenticated,
    currentUser: currentUser.user,
    handleLoginSuccess,
    handleDismiss,
  };
}
