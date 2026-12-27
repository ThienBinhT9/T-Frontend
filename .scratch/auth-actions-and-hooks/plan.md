# Implementation Plan: Chuẩn Hóa Module `@auth`, Zod Schemas, Server Actions (`login`/`register`/`logout`) & `mutationOptions`

- **Effort Slug:** `auth-actions-and-hooks`
- **Workflow:** `feature-medium-flow.md` (Phase 4 — `/writing-plans`)
- **Spec:** [`spec.md`](./spec.md)
- **Tickets:**
  - [`tasks/01-networking-action-bridge-and-app-mutation.md`](./tasks/01-networking-action-bridge-and-app-mutation.md)
  - [`tasks/02-auth-module-structure-and-zod-schemas.md`](./tasks/02-auth-module-structure-and-zod-schemas.md)
  - [`tasks/03-auth-server-actions-mutations-and-session-hooks.md`](./tasks/03-auth-server-actions-mutations-and-session-hooks.md)

---

## 1. File Structure

| File | Action | Module / Layer | Responsibility |
|---|---|---|---|
| `src/networking/response.ts` | Modify | Core Networking | Bổ sung `runServerAction` & `unwrapServerAction` truyền `IApiSuccess<TData> \| IApiError` an toàn qua Next.js Server Action. |
| `src/networking/index.ts` | Modify | Core Networking | Export `runServerAction`, `unwrapServerAction`. |
| `src/hooks/useAppMutation.ts` | Modify | Core Hooks | Mở rộng `TAppMutation` kế thừa `UseMutationOptions` để tương thích 100% với `mutationOptions()`. |
| `src/modules/auth/constants/auth.ts` | Delete | `@auth` | Đổi tên sang `constants/validation.ts`. |
| `src/modules/auth/constants/storage.ts` | Delete | `@auth` | Gỡ bỏ các key `localStorage` cũ không còn sử dụng. |
| `src/modules/auth/constants/validation.ts` | Create | `@auth` | Chứa `AUTH_LIMITS` (`MIN_PASSWORD_LENGTH`, `VERIFY_CODE_LENGTH`) và `USERNAME_REGEX`. |
| `src/modules/auth/constants/index.ts` | Modify | `@auth` | Export `./validation`. |
| `src/modules/auth/utils.ts` | Delete | `@auth` | Chuyển vào thư mục `utils/index.ts`. |
| `src/modules/auth/utils/index.ts` | Create | `@auth` | Chứa `getUserType(user)` và `resolveSafeCallbackUrl(rawUrl, fallback)`. |
| `src/modules/auth/locales/auth.vi.json` & `auth.en.json` | Modify | `@auth` | Khóa validation & thông báo lỗi song ngữ VI / EN. |
| `src/modules/auth/services/schema.ts` | Create | `@auth` | Zod v4 `loginSchema`, `registerSchema`, `LoginInput`, `RegisterInput`. |
| `src/modules/auth/services/actions.ts` | Modify | `@auth` | `"use server"`: `loginAction`, `registerAction`, `logoutAction`, `clearSessionCookiesAction`. |
| `src/modules/auth/services/mutations.ts` | Create | `@auth` | `AUTH_MUTATION_KEYS` & `authMutations` (`login`, `register`, `logout`) bọc `mutationOptions()`. |
| `src/modules/auth/hooks/useAuthSession.ts` $\rightarrow$ `hooks/session.ts` | Rename / Modify | `@auth/hooks` | `useCurrentUser`, `useRequireAuth`, `useAuthDialog` + xử lý trọn gói sau Login/Register (Modal vs Page `?callbackUrl`) & Logout (`handleLogoutSuccess`). |
| `src/modules/auth/hooks/index.ts` | Modify | `@auth/hooks` | Export `* from "./session"`. |

---

## 2. Interfaces & Cross-Task Contracts

- **Task 01 Produces:**
  - `runServerAction<TData>(fn: () => Promise<IApiSuccess<TData>>): Promise<IApiSuccess<TData> | IApiError>` (`@/networking`)
  - `unwrapServerAction<TData>(actionPromise: Promise<IApiSuccess<TData> | IApiError>): Promise<IApiSuccess<TData>>` (`@/networking`)
  - `useAppMutation` tương thích trực tiếp với `mutationOptions(...)` (`@/hooks/useAppMutation`)
- **Task 02 Produces:**
  - `AUTH_LIMITS`, `USERNAME_REGEX` (`@/modules/auth`)
  - `getUserType(user?: IUser | null): TUserType`, `resolveSafeCallbackUrl(rawUrl?: string | null, fallback?: string): string` (`@/modules/auth`)
  - `loginSchema`, `registerSchema`, `LoginInput`, `RegisterInput` (`@/modules/auth/services/schema`)
- **Task 03 Consumes:** Task 01 & Task 02
- **Task 03 Produces:**
  - `loginAction(payload: ILoginRequest): Promise<IApiSuccess<IUser> | IApiError>` (`@/modules/auth/services/actions`)
  - `registerAction(payload: IRegisterRequest): Promise<IApiSuccess<IUser> | IApiError>` (`@/modules/auth/services/actions`)
  - `logoutAction(): Promise<IApiSuccess<null> | IApiError>`, `clearSessionCookiesAction(): Promise<void>` (`@/modules/auth/services/actions`)
  - `AUTH_MUTATION_KEYS`, `authMutations` (`login`, `register`, `logout`) (`@/modules/auth/services/mutations`)
  - `useCurrentUser()`, `useRequireAuth()`, `useAuthDialog()`, `useAuthSession()`, `resetPendingAuthAction()` (`@/modules/auth/hooks`)

---

## 3. Global Constraints

1. **Bảo mật Token & Input (`security.md`):**
   - `loginAction` và `registerAction` bắt buộc cắt bỏ `accessToken` và `refreshToken` trước khi trả về trình duyệt (`return { ...response, data: response.data.user }`).
   - Validate dữ liệu đầu vào bằng Zod v4 (`z.email`, `z.flattenError`) ngay đầu `loginAction` / `registerAction` trước khi gọi `authApi`.
   - `resolveSafeCallbackUrl` chặn cả `//evil.com` lẫn `/\evil.com` (bypass dấu gạch chéo ngược trên trình duyệt) và chặn các route `guest` (`/login`, `/register`).
2. **Code Quality (`clean-code.md` & `eslint.config.mjs`):**
   - Mọi file `.ts` ≤ 150 dòng; giữ nguyên cấu trúc `TAppMutationFn` & `executeMutation` trong `useAppMutation.ts` giống hệt `useAppQuery.ts`.
   - Tái sử dụng `PROFILE_LIMITS` và `RESERVED_USERNAMES` qua cổng công khai `@/modules/profile` (không import thọc sâu nội bộ module khác).
   - Không gọi `normalizeSuccess` ở bất kỳ nơi nào ngoài `src/networking/` (`runServerAction` tự chuẩn hóa kết quả `void` về `normalizeSuccess(200, null)` ngay bên trong `src/networking/response.ts`).

---

## 4. Review Focus — 5 Failure Modes Ngầm Cần Test Kỹ

1. **Failure Mode #1 — Mất `error.message` khi serialize qua Server Action:** Trong JS, `Error.prototype.message` có `enumerable: false`. Nếu chỉ viết `{ ...appError }` mà thiếu `message: appError.message`, thông báo lỗi tiếng Việt sẽ bị rơi mất trên Production.
2. **Failure Mode #2 — Lộ `accessToken` / `refreshToken` xuống trình duyệt ở `loginAction` & `registerAction`:** Phải có assertion kiểm tra kết quả trả về từ `loginAction` / `registerAction` tuyệt đối không chứa khóa `accessToken` hay `refreshToken`.
3. **Failure Mode #3 — Open Redirect qua `callbackUrl=/\evil.com` hoặc lặp vô tận `callbackUrl=/login`:** Nhiều hàm kiểm tra chỉ chặn `//evil.com` mà quên dấu `\` (`/\evil.com` trình duyệt tự đổi thành `//evil.com`), hoặc cho phép redirect ngược lại `/login`.
4. **Failure Mode #4 — `logoutAction` bị kẹt khi Backend sập / `refreshToken` đã hết hạn sẵn:** Nếu `authApi.logout` trả `401` hoặc `500`, `logoutAction` vẫn **bắt buộc** phải gọi `clearTokens()` xóa sạch 2 JWT cookies (nhưng giữ nguyên `guest_id`) và trả thành công để người dùng luôn đăng xuất được.
5. **Failure Mode #5 — Nhầm lẫn điều hướng sau Login giữa `<AuthDialog />` và trang `/login`:** Khi mở Modal trên trang sản phẩm `/marketplace` mà đăng nhập xong lại nhảy về `/` (thay vì đóng Modal đứng nguyên ở `/marketplace`), hoặc ngược lại đứng ở `/login?callbackUrl=%2Ffollowing` mà đăng nhập xong không chuyển sang `/following`.

---

## 5. Task Breakdown (TDD Cycle)

### Task 01: Cầu Nối Server Action (`runServerAction` / `unwrapServerAction`) & Tương Thích `mutationOptions()`

- [x] **Step 1: Write failing tests**
  - Bổ sung vào `tests/networking/response.test.ts`:
    - `runServerAction` khi thành công trả nguyên `IApiSuccess<TData>`.
    - `runServerAction` khi `fn` throw `AppApiError` (kèm `fieldErrors`) trả plain object (`!(res instanceof Error)`) giữ đủ `status`, `code`, `message`, `fieldErrors`.
    - `unwrapServerAction` trả `IApiSuccess<TData>` khi thành công và throw đúng instance `AppApiError` khi nhận `IApiError`.
  - Bổ sung vào `tests/hooks/use-app-query.test.tsx`: test `useAppMutation` nhận trực tiếp `...mutationOptions({ mutationKey, mutationFn })`.
- [x] **Step 2: Run → verify FAIL**
  - Chạy `./node_modules/.bin/vitest run tests/networking/response.test.ts tests/hooks/use-app-query.test.tsx` — xác nhận FAIL.
- [x] **Step 3: Write minimal implementation**
  - **`src/networking/response.ts`** *(export thêm tại `src/networking/index.ts`)*:
    ```ts
    export async function runServerAction<TData = null>(
      fn: () => Promise<IApiSuccess<TData> | void>,
    ): Promise<IApiSuccess<TData> | IApiError> {
      try {
        const result = await fn();
        return result ?? normalizeSuccess<TData>(200, null);
      } catch (error) {
        const appError = normalizeError({ rawError: error });
        return { ...appError, message: appError.message };
      }
    }

    export async function unwrapServerAction<TData>(
      actionPromise: Promise<IApiSuccess<TData> | IApiError>,
    ): Promise<IApiSuccess<TData>> {
      const result = await actionPromise;
      if ("code" in result) throw new AppApiError(result);

      return result;
    }
    ```
  - **`src/hooks/useAppMutation.ts`**:
    ```ts
    export type TAppMutation<TData = unknown, TVariables = void, TContext = unknown> =
      UseMutationOptions<IApiSuccess<TData>, AppApiError, TVariables, TContext> & {
        useAppProcessing?: boolean;
      };

    export const useAppMutation = <TData = unknown, TVariables = void, TContext = unknown>({
      mutationFn,
      useAppProcessing = false,
      ...options
    }: TAppMutation<TData, TVariables, TContext>) => {
      const executeMutation = (variables: TVariables): Promise<IApiSuccess<TData>> => {
        const fn = mutationFn as TAppMutationFn<TData, TVariables>;

        if (useAppProcessing) {
          return withAppProcessFunc(() => fn(variables));
        }

        return fn(variables);
      };

      return useMutation({
        ...options,
        mutationFn: mutationFn ? executeMutation : undefined,
      });
    };
    ```
- [x] **Step 4: Run → verify PASS**
  - Chạy `./node_modules/.bin/vitest run tests/networking/response.test.ts tests/hooks/use-app-query.test.tsx` & `./node_modules/.bin/tsc --noEmit`.
- [x] **Step 5: Commit**

---

### Task 02: Chuẩn Hóa Cấu Trúc `@auth` (`constants`, `utils`, `locales`) & Zod Validation (`services/schema.ts`)

- [x] **Step 1: Write failing tests**
  - Chuyển `tests/modules/auth/utils.test.ts` sang `tests/modules/auth/utils/index.test.ts`, bổ sung test cho `resolveSafeCallbackUrl`:
    - Giữ nguyên `/following?tab=recent`.
    - Chặn `https://evil.com`, `//evil.com`, `/\evil.com`, `javascript:alert(1)`, `/login`, `/register` $\rightarrow$ trả về `"/"`.
  - Tạo `tests/modules/auth/services/schema.test.ts`:
    - Test `loginSchema` (email hợp lệ/sai, password `< 6` ký tự).
    - Test `registerSchema` (username chữ hoa/ký tự lạ, vượt 30 ký tự, nằm trong `RESERVED_USERNAMES` như `"admin"`, `"login"`, `"me"`; fullName rỗng hoặc vượt 50 ký tự).
- [x] **Step 2: Run → verify FAIL**
  - Chạy `./node_modules/.bin/vitest run tests/modules/auth/utils/ tests/modules/auth/services/schema.test.ts` — xác nhận FAIL.
- [x] **Step 3: Write minimal implementation**
  - Xóa `src/modules/auth/constants/auth.ts` & `storage.ts`; tạo **`src/modules/auth/constants/validation.ts`** *(cập nhật `constants/index.ts`)*:
    ```ts
    export const AUTH_LIMITS = {
      MIN_USERNAME_LENGTH: 3,
      MIN_PASSWORD_LENGTH: 6,
      VERIFY_CODE_LENGTH: 6,
    } as const;

    export const USERNAME_REGEX = /^[a-z0-9._]+$/;
    ```
  - Xóa `src/modules/auth/utils.ts`; tạo **`src/modules/auth/utils/index.ts`**:
    ```ts
    import { AUTH_ROUTES } from "../routes";
    import type { IUser, TUserType } from "../types";

    const GUEST_PATHS = new Set<string>(Object.values(AUTH_ROUTES).map((route) => route.path));

    export function getUserType(user?: IUser | null): TUserType {
      return user?.id ? "standard" : "anonymous";
    }

    export function resolveSafeCallbackUrl(rawUrl?: string | null, fallback = "/"): string {
      if (!rawUrl) return fallback;

      const trimmed = rawUrl.trim();
      if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
        return fallback;
      }

      const [pathnameOnly] = trimmed.split(/[?#]/);
      if (GUEST_PATHS.has(pathnameOnly)) {
        return fallback;
      }

      return trimmed;
    }
    ```
  - Cập nhật `src/modules/auth/locales/auth.vi.json` & `auth.en.json` với bộ key validation chuẩn.
  - Tạo **`src/modules/auth/services/schema.ts`** (Zod v4):
    ```ts
    import { z } from "zod";
    import { PROFILE_LIMITS, RESERVED_USERNAMES } from "@/modules/profile";
    import { AUTH_LIMITS, USERNAME_REGEX } from "../constants";

    export const loginSchema = z.object({
      email: z.email("validation.invalidEmail"),
      password: z.string().min(AUTH_LIMITS.MIN_PASSWORD_LENGTH, "validation.passwordMin"),
    });

    export const registerSchema = z.object({
      email: z.email("validation.invalidEmail"),
      username: z
        .string()
        .trim()
        .min(AUTH_LIMITS.MIN_USERNAME_LENGTH, "validation.usernameMin")
        .max(PROFILE_LIMITS.MAX_USERNAME_LENGTH, "validation.usernameMax")
        .regex(USERNAME_REGEX, "validation.usernameFormat")
        .refine((val) => !RESERVED_USERNAMES.has(val.toLowerCase()), "validation.usernameReserved"),
      fullName: z
        .string()
        .trim()
        .min(1, "validation.fullNameRequired")
        .max(PROFILE_LIMITS.MAX_FULLNAME_LENGTH, "validation.fullNameMax"),
      password: z.string().min(AUTH_LIMITS.MIN_PASSWORD_LENGTH, "validation.passwordMin"),
    });

    export type LoginInput = z.infer<typeof loginSchema>;
    export type RegisterInput = z.infer<typeof registerSchema>;
    ```
- [x] **Step 4: Run → verify PASS**
  - Chạy `./node_modules/.bin/vitest run tests/modules/auth/utils/ tests/modules/auth/services/schema.test.ts` & `./node_modules/.bin/tsc --noEmit`.
- [x] **Step 5: Commit**

---

### Task 03: Server Actions (`login`/`register`/`logout`), `services/mutations.ts` & Chuẩn Hóa `hooks/session.ts`

- [x] **Step 1: Write failing tests**
  - Mở rộng `tests/modules/auth/services/actions.test.ts`:
    - `loginAction` / `registerAction`: payload sai schema trả `IApiError` (`VALIDATION_ERROR` + `fieldErrors`) không gọi `authApi`; payload đúng gọi `setTokens()` đóng 2 JWT cookies và trả `IApiSuccess<IUser>` (**không có `accessToken` / `refreshToken`**).
    - `logoutAction`: đọc `refreshToken` gọi `authApi.logout`, luôn xóa 2 JWT cookies và giữ nguyên `guest_id` kể cả khi `authApi.logout` bị lỗi `500`.
  - Đổi `tests/modules/auth/hooks/useAuthSession.test.tsx` sang `tests/modules/auth/hooks/session.test.tsx`, mở rộng test:
    - Kiểm tra `authMutations.login()`, `register()`, `logout()` đi qua `useAppMutation`.
    - Kiểm tra `handleLoginSuccess` khi ở trang `/login?callbackUrl=%2Ffollowing` (chuyển sang `/following`) vs khi mở `<AuthDialog />` (đóng Modal, giữ trang hiện tại, chạy `pendingAuthAction`).
    - Kiểm tra `handleLogoutSuccess` khi đứng ở `/` (`public` $\rightarrow$ ở lại trang + `router.refresh()`) vs khi đứng ở `/following` (`private` $\rightarrow$ `router.replace("/login")` + `router.refresh()`).
- [x] **Step 2: Run → verify FAIL**
  - Chạy `./node_modules/.bin/vitest run tests/modules/auth/` — xác nhận FAIL.
- [x] **Step 3: Write minimal implementation**
  - **`src/modules/auth/services/actions.ts`** (`"use server"`):
    ```ts
    "use server";

    import { z } from "zod";
    import {
      API_ERROR_CODE,
      AppApiError,
      type IApiError,
      type IApiSuccess,
      runServerAction,
    } from "@/networking";
    import { clearTokens, getTokens, setTokens } from "@/networking/refresh";
    import type { ILoginRequest, IRegisterRequest, IUser } from "../types";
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

    export async function loginAction(
      payload: ILoginRequest,
    ): Promise<IApiSuccess<IUser> | IApiError> {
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

    export async function registerAction(
      payload: IRegisterRequest,
    ): Promise<IApiSuccess<IUser> | IApiError> {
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

    export async function logoutAction(): Promise<IApiSuccess<null> | IApiError> {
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
    ```
  - **`src/modules/auth/services/mutations.ts`**:
    ```ts
    import { mutationOptions } from "@tanstack/react-query";
    import { unwrapServerAction } from "@/networking";
    import type { ILoginRequest, IRegisterRequest } from "../types";
    import { loginAction, logoutAction, registerAction } from "./actions";

    export const AUTH_MUTATION_KEYS = {
      login: ["auth", "login"] as const,
      register: ["auth", "register"] as const,
      logout: ["auth", "logout"] as const,
    } as const;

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
    ```
  - Đổi `useAuthSession.ts` $\rightarrow$ **`src/modules/auth/hooks/session.ts`** *(cập nhật `hooks/index.ts`)*:
    - `handleLoginSuccess(response: IApiSuccess<IUser>)`: nhận thẳng `IApiSuccess<IUser>`, tự kiểm tra `useSystemStore.getState().isAuthDialogOpen` để xử lý cả chế độ Modal lẫn chế độ Page (`?callbackUrl` qua `resolveSafeCallbackUrl` + `router.replace`).
    - Bổ sung `handleLogoutSuccess()` (dọn sạch cache + Zustand, kiểm tra `routeMatcher`: nếu route hiện tại là `private` thì `router.replace(ROUTER_REDIRECTS.unauthenticated)` + `router.refresh()`, nếu là `public` thì giữ nguyên trang + `router.refresh()`).
- [x] **Step 4: Run → verify PASS**
  - Chạy `./node_modules/.bin/tsc --noEmit`, `./node_modules/.bin/eslint`, và full `./node_modules/.bin/vitest run`.
- [x] **Step 5: Code Review & Tạo `verification-checklist.md` (Phase 6 & Phase 7)**
