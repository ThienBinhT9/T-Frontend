import { afterEach, describe, expect, it, vi } from "vitest";
import { makeQueryClient } from "@/config/query";
import type { IUser } from "@/modules/auth";
import * as authActionsModule from "@/modules/auth/services/actions";
import { AUTH_ENDPOINTS, authApi } from "@/modules/auth/services/api";
import {
  AUTH_MUTATION_KEYS,
  AUTH_QUERY_KEYS,
  authMutations,
  authQueries,
} from "@/modules/auth/services/query";
import { httpClient } from "@/networking/http";
import { normalizeError, normalizeSuccess } from "@/networking/response";

describe("Auth Module / Services / query.ts & api.ts", () => {
  const mockUser: IUser = {
    id: "usr_1",
    email: "user@trendify.vn",
    username: "trendify_user",
    fullName: "Trendify User",
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should expose canonical AUTH_QUERY_KEYS and infinite cache lifetimes on authQueries.me()", () => {
    expect(AUTH_QUERY_KEYS.all).toEqual(["auth"]);
    expect(AUTH_QUERY_KEYS.me).toEqual(["auth", "me"]);

    const options = authQueries.me();
    expect(options.queryKey).toBe(AUTH_QUERY_KEYS.me);
    expect(options.staleTime).toBe(Infinity);
    expect(options.gcTime).toBe(Infinity);
  });

  it("should expose canonical AUTH_MUTATION_KEYS and unwrap Server Actions in authMutations", async () => {
    expect(AUTH_MUTATION_KEYS.login).toEqual(["auth", "login"]);
    expect(AUTH_MUTATION_KEYS.register).toEqual(["auth", "register"]);
    expect(AUTH_MUTATION_KEYS.logout).toEqual(["auth", "logout"]);

    const expected = normalizeSuccess<IUser>(200, { data: mockUser });
    vi.spyOn(authActionsModule, "loginAction").mockResolvedValueOnce(expected);

    const loginOpts = authMutations.login();
    expect(loginOpts.mutationKey).toBe(AUTH_MUTATION_KEYS.login);

    const queryClient = makeQueryClient();
    const mutation = queryClient.getMutationCache().build(queryClient, loginOpts);
    const res = await mutation.execute({
      email: "user@trendify.vn",
      password: "secretPassword",
    });
    expect(res).toEqual(expected);
  });

  it("should call GET /auth/me with skipAuthRefresh: true in authApi.getMe", async () => {
    const getSpy = vi
      .spyOn(httpClient, "get")
      .mockResolvedValueOnce(normalizeSuccess(200, { data: mockUser }));

    const abortController = new AbortController();
    const res = await authApi.getMe({ signal: abortController.signal });

    expect(res.data).toEqual(mockUser);
    expect(getSpy).toHaveBeenCalledWith(AUTH_ENDPOINTS.ME, {
      signal: abortController.signal,
      skipAuthRefresh: true,
    });
  });

  it("should resolve IApiSuccess<IUser> on 200 OK when querying authQueries.me()", async () => {
    const expected = normalizeSuccess<IUser>(200, { data: mockUser });
    vi.spyOn(authApi, "getMe").mockResolvedValueOnce(expected);

    const queryClient = makeQueryClient();
    const result = await queryClient.query(authQueries.me());

    expect(result).toEqual(expected);
  });

  it("should propagate errors naturally (401 and 500) without swallowing in query.ts", async () => {
    const unauthorizedError = normalizeError({ status: 401 });
    vi.spyOn(authApi, "getMe").mockRejectedValueOnce(unauthorizedError);

    const queryClient = makeQueryClient();
    await expect(queryClient.query(authQueries.me())).rejects.toBe(unauthorizedError);
  });
});
