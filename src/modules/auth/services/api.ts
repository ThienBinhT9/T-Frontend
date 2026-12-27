import { httpClient } from "@/networking";
import { IAuthResponse, ILoginRequest, ILogoutRequest, IRegisterRequest, IUser } from "../types";

export const AUTH_ENDPOINTS = {
  LOGIN: "/auth/login",
  REGISTER: "/auth/register",
  LOGOUT: "/auth/logout",
  ME: "/auth/me",
} as const;

export const authApi = {
  login: (payload: ILoginRequest) =>
    httpClient.post<IAuthResponse>(AUTH_ENDPOINTS.LOGIN, {
      body: payload,
      skipAuthRefresh: true,
    }),

  register: (payload: IRegisterRequest) =>
    httpClient.post<IAuthResponse>(AUTH_ENDPOINTS.REGISTER, {
      body: payload,
      skipAuthRefresh: true,
    }),

  logout: (payload: ILogoutRequest) =>
    httpClient.post<null>(AUTH_ENDPOINTS.LOGOUT, {
      body: payload,
      skipAuthRefresh: true,
    }),

  getMe: (options?: { signal?: AbortSignal }) =>
    httpClient.get<IUser>(AUTH_ENDPOINTS.ME, {
      ...options,
      skipAuthRefresh: true,
    }),
};
