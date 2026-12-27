import type { ITokens } from "@/networking";

export type TUserType = "anonymous" | "standard";

export interface IUser {
  id: string;
  email: string;
  username: string;
  fullName: string;
  avatarUrl?: string | null;
}

export interface ILoginRequest {
  email: string;
  password: string;
}

export interface IRegisterRequest {
  email: string;
  username: string;
  fullName: string;
  password: string;
}

export interface ILogoutRequest {
  refreshToken: string;
}

export interface IAuthResponse extends ITokens {
  user: IUser;
}
