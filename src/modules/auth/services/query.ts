import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { unwrapServerAction } from "@/networking";
import type { ILoginRequest, IRegisterRequest } from "../types";
import { loginAction, logoutAction, registerAction } from "./actions";
import { authApi } from "./api";

export const AUTH_QUERY_KEYS = {
  all: ["auth"] as const,
  me: ["auth", "me"] as const,
} as const;

export const AUTH_MUTATION_KEYS = {
  login: ["auth", "login"] as const,
  register: ["auth", "register"] as const,
  logout: ["auth", "logout"] as const,
} as const;

export const authQueries = {
  me: () =>
    queryOptions({
      queryKey: AUTH_QUERY_KEYS.me,
      staleTime: Infinity,
      gcTime: Infinity,
      queryFn: ({ signal }) => authApi.getMe({ signal }),
    }),
};

export const authMutations = {
  login: () =>
    mutationOptions({
      mutationKey: AUTH_MUTATION_KEYS.login,
      mutationFn: (payload: ILoginRequest) => unwrapServerAction(loginAction(payload)),
    }),

  register: () =>
    mutationOptions({
      mutationKey: AUTH_MUTATION_KEYS.register,
      mutationFn: (payload: IRegisterRequest) => unwrapServerAction(registerAction(payload)),
    }),

  logout: () =>
    mutationOptions({
      mutationKey: AUTH_MUTATION_KEYS.logout,
      mutationFn: () => unwrapServerAction(logoutAction()),
    }),
};
