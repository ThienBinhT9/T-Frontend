"use server";

import { z } from "zod";
import { API_ERROR_CODE, AppApiError, runServerAction } from "@/networking";
import { clearTokens, getTokens, setTokens } from "@/networking/refresh";
import type { ILoginRequest, IRegisterRequest } from "../types";
import { authApi } from "./api";
import { loginSchema, registerSchema } from "./schema";

function validateInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new AppApiError({
      status: 422,
      code: API_ERROR_CODE.VALIDATION_ERROR,
      message: "Validation failed",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    });
  }

  return parsed.data;
}

export async function loginAction(payload: ILoginRequest) {
  return runServerAction(async () => {
    const validPayload = validateInput(loginSchema, payload);
    const response = await authApi.login(validPayload);

    await setTokens({
      accessToken: response.data.accessToken,
      refreshToken: response.data.refreshToken,
    });

    return { ...response, data: response.data.user };
  });
}

export async function registerAction(payload: IRegisterRequest) {
  return runServerAction(async () => {
    const validPayload = validateInput(registerSchema, payload);
    const response = await authApi.register(validPayload);

    await setTokens({
      accessToken: response.data.accessToken,
      refreshToken: response.data.refreshToken,
    });

    return { ...response, data: response.data.user };
  });
}

export async function logoutAction() {
  return runServerAction(async () => {
    const { refreshToken } = await getTokens();

    if (refreshToken) {
      await authApi.logout({ refreshToken }).catch(() => {
        // Bỏ qua nếu phiên trên Backend đã hết hạn sẵn để user luôn đăng xuất được
      });
    }

    await clearTokens();
  });
}

export async function clearSessionCookiesAction(): Promise<void> {
  await clearTokens();
}
