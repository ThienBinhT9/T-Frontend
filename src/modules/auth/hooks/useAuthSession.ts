"use client";

import { useQueryClient } from "@tanstack/react-query";
import { routeMatcher, ROUTER_REDIRECTS } from "@/config/routes";
import { QUERY_PARAMS_KEYS } from "@/constants/query-params";
import { useAppRouter } from "@/hooks/useAppRouter";
import type { IApiSuccess } from "@/networking";
import { resetAllSessionStores, useSystemStore } from "@/store";
import type { TAppHref } from "@/types/routes";
import { extractLocaleAndPath } from "@/utils/routes";
import { AUTH_ROUTES } from "../routes";
import { authQueries } from "../services/query";
import type { IUser } from "../types";
import { resolveSafeCallbackUrl } from "../utils";
import { useCurrentUser } from "./useCurrentUser";

export function useAuthSession() {
  const router = useAppRouter();
  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();
  const closeAuthDialog = useSystemStore((s) => s.closeAuthDialog);

  const clearSessionState = () => {
    void queryClient.resetQueries();
    queryClient.clear();
    resetAllSessionStores();
  };

  const handleLoginSuccess = (response: IApiSuccess<IUser>) => {
    const nextUser = response.data;
    const { isAuthDialogOpen, pendingAuthAction } = useSystemStore.getState();

    if (!isAuthDialogOpen) {
      const params =
        typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const targetUrl = resolveSafeCallbackUrl(
        params?.get(QUERY_PARAMS_KEYS.CALLBACK_URL),
        ROUTER_REDIRECTS.authenticated,
      );

      queryClient.setQueryData(authQueries.me().queryKey, response);
      void queryClient.invalidateQueries();
      router.replace(targetUrl as TAppHref);
      router.refresh();
      return;
    }

    const isSwitchingAccount =
      currentUser.isAuthenticated && currentUser.user?.id !== nextUser.id;
    if (isSwitchingAccount) {
      clearSessionState();
      queryClient.setQueryData(authQueries.me().queryKey, response);
      router.refresh();
      return;
    }

    closeAuthDialog();
    queryClient.setQueryData(authQueries.me().queryKey, response);
    void queryClient.invalidateQueries();
    router.refresh();
    pendingAuthAction?.();
  };

  const handleLogoutSuccess = () => {
    clearSessionState();

    const currentPath =
      typeof window !== "undefined"
        ? extractLocaleAndPath(window.location.pathname).path
        : "/";
    const currentRoute = routeMatcher.findMatchingRoute(currentPath);

    if (!currentRoute || currentRoute.access === "private") {
      router.replace(AUTH_ROUTES.login.buildPath());
    }

    router.refresh();
  };

  return {
    currentUser,
    clearSessionState,
    handleLoginSuccess,
    handleLogoutSuccess,
  };
}
