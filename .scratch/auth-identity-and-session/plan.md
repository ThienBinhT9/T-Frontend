# Implementation Plan: Kiến Trúc `guest_id` Anonymous + `Standard User` JWT, Hết Hạn Phiên & Vòng Đời State

- **Effort Slug:** `auth-identity-and-session`
- **Workflow:** `epic-flow.md` (Phase 4 — `/writing-plans`)
- **Spec:** [`spec.md`](./spec.md)
- **Wayfinder Map:** [`tasks/00-map.md`](./tasks/00-map.md)
- **ADR:** [`docs/adr/0008-identity-tiers-and-session-lifecycle.md`](../../docs/adr/0008-identity-tiers-and-session-lifecycle.md)

---

## 1. File Structure

| File | Action | Module / Layer | Responsibility |
|---|---|---|---|
| `src/constants/cookies.ts` | Modify | Core Constants | Thêm `COOKIE_KEYS.GUEST_ID = "guest_id"` và `COOKIE_MAX_AGE.GUEST = 31536000` (365 ngày). |
| `src/constants/query-client.ts` | Modify | Core Constants | Thêm `SESSION_USER_QUERY_KEY = ["auth", "me"] as const`. |
| `src/networking/constants.ts` | Modify | Core Networking | Thêm `NETWORK_HEADERS.GUEST_ID = "x-guest-id"` và `AUTH_REFRESH_ENDPOINT = "/auth/refresh"`. |
| `src/networking/refresh.ts` | Modify | Core Networking | Dùng `AUTH_REFRESH_ENDPOINT` thay vì import `@/modules/auth` (`clearTokens()` chỉ xóa 2 JWT cookies, giữ nguyên `guest_id`). |
| `src/modules/auth/constants/endpoints.ts` | Delete | `@auth` | Gọn bỏ (xóa export khỏi `src/modules/auth/constants/index.ts`); viết thẳng endpoint trong `api.ts`. |
| `src/proxy.ts` | Modify | Core Proxy | Tự sinh `guest_id` UUID (0.01ms, bỏ qua khi prefetch) gắn vào cả `request.cookies` và `response.cookies`. |
| `src/networking/adapters/server.ts` | Modify | Core Networking | Ưu tiên gắn `Authorization: Bearer <accessToken>`; **chỉ khi không có `accessToken`** mới đính kèm `x-guest-id`. |
| `src/store/system.ts` | Modify | Core Store | Cờ boolean tối giản `isAuthDialogOpen: boolean`, `openAuthDialog()`, `closeAuthDialog()` (idempotent). |
| `src/networking/adapters/browser.ts` & `index.ts` | Modify | Core Networking | Route-Aware `401` (`private` $\rightarrow$ xóa state ngay + khóa chống bão `401` + redirect `/login`; `public` $\rightarrow$ Deferred Clear + `openAuthDialog()`; `guest` $\rightarrow$ xóa state không loop). |
| `src/modules/auth/utils.ts` | Create | `@auth` | Helper tập trung `getUserType(user): "anonymous" \| "standard"` (≤ 20 dòng, server-safe), re-export qua `src/modules/auth/index.ts`. |
| `src/modules/auth/services/api.ts` | Modify | `@auth` | Viết trực tiếp `/auth/login`, `/auth/register`, `/auth/logout`, `/auth/me` (`getMe` với `skipAuthRefresh: true`). |
| `src/modules/auth/services/queries.ts` | Modify | `@auth` | `AUTH_QUERY_KEYS.me()` + `authQueries.me()` (`staleTime: Infinity, gcTime: Infinity`, bắt `401` trả `null`). |
| `src/modules/auth/services/actions.ts` | Modify | `@auth` | `"use server"` + `clearSessionCookiesAction()` gọi `clearTokens()`. |
| `src/app/[locale]/(main)/layout.tsx` | Modify | App Shell | Conditional Server Prefetch (`!accessToken` $\rightarrow$ set `me = null` tốn 0 API; có `accessToken` $\rightarrow$ `prefetchQuery(authQueries.me())`) bọc `<HydrateQueryProvider>`. |
| `src/modules/auth/hooks/useAuthSession.ts` & `index.ts` | Create | `@auth/hooks` | `"use client"`: `useCurrentUser()`, `useRequireAuth(callback?)` (lưu tạm callback điều hướng Sidebar), `useAuthDialog()` (gom trọn Ma trận State). |
| `eslint.config.mjs` & `.agents/rules/state-management.md` | Modify | Governance | Đồng bộ ví dụ tên selector từ `isSessionExpiredOpen` sang `isAuthDialogOpen` / `openAuthDialog()`. |

---

## 2. Interfaces & Cross-Task Contracts

- **Task 01 Produces:**
  - `COOKIE_KEYS.GUEST_ID: "guest_id"`, `COOKIE_MAX_AGE.GUEST: 31536000` (`@/constants/cookies`)
  - `NETWORK_HEADERS.GUEST_ID: "x-guest-id"`, `AUTH_REFRESH_ENDPOINT: "/auth/refresh"` (`@/networking/constants`)
  - `proxy(request)` tự động cấp `guest_id` & `serverAdapter.buildHeaders` ưu tiên `Bearer` > `x-guest-id`
- **Task 02 Produces:**
  - `SESSION_USER_QUERY_KEY: readonly ["auth", "me"]` (`@/constants/query-client`)
  - `ISystemStore { isAuthDialogOpen: boolean; openAuthDialog: () => void; closeAuthDialog: () => void }` (`@/store/system`)
  - `IHandleSessionExpiredOptions`, `handleSessionExpired(actionOrOptions?)`, `resetSessionExpirationGuard()` (`@/networking/adapters/browser`)
- **Task 03 Consumes:** Task 01 & `SESSION_USER_QUERY_KEY`
- **Task 03 Produces:**
  - `TUserType = "anonymous" | "standard"`, `getUserType(user): TUserType` (`@/modules/auth`)
  - `authApi.getMe`, `AUTH_QUERY_KEYS.me`, `authQueries.me`, `clearSessionCookiesAction`
- **Task 04 Consumes:** Tasks 01, 02, 03
- **Task 04 Produces:**
  - `useCurrentUser()`, `useRequireAuth()`, `useAuthDialog()`, `resetPendingAuthAction()` (`@/modules/auth/hooks`)

---

## 3. Global Constraints & Domain Conventions

1. **Bảo mật & Thứ tự ưu tiên Định danh (BE ↔ FE):**
   - Frontend **tuyệt đối không bao giờ tự gửi `user_id` trần** ở header hay body (`user_id` của Standard User chỉ lấy từ chữ ký JWT `access_token`).
   - Trên `serverAdapter`: có `accessToken` thì chỉ đính kèm `Authorization: Bearer <accessToken>`; chỉ khi **không có `accessToken`** mới đính kèm `x-guest-id`.
   - Trên Backend Middleware: luôn kiểm tra `access_token` trước (`actorType = "standard"`); chỉ khi không có `access_token` mới đọc `guest_id` (`actorType = "anonymous"`).
   - Không lưu token hay thông tin `IUser` xuống `localStorage`.
2. **Quy ước UX Sidebar / Điều hướng cho `Anonymous User`:**
   - **Nhóm A — Tính năng chính (*Following, Tạo bài, Tin nhắn, Thông báo, Đơn hàng*):** Vẫn hiển thị cho `Anonymous User`; khi bấm vào gọi `requireAuth(() => router.push(href))` để **mở Modal ngay tại chỗ (0ms)** (không điều hướng mù sang `proxy.ts` làm mất trang đang xem). Khi đăng nhập thành công trên Modal sẽ tự chạy callback nhảy sang trang vừa bấm!
   - **Nhóm B — Quản trị tài khoản nội bộ (*Settings, Insights cá nhân, Đăng xuất*):** Ẩn đi khi `!isAuthenticated`.
3. **Code Quality & Vercel React Best Practices:**
   - File `.ts` ≤ 150 dòng, `.tsx` ≤ 200 dòng; `I*` cho interface, `T*` cho type alias, 0 `any`.
   - `bundle-barrel-imports`: import trực tiếp `@/store/createStore`, `@/store/system`, `@/networking/refresh` (không kéo `"use client"` vào `src/modules/auth/index.ts` hay `src/networking/`).
   - `rerender-defer-reads`: `useRequireAuth()` đọc `queryClient.getQueryData(SESSION_USER_QUERY_KEY)` bên trong callback, không subscribe store tránh re-render thừa.
   - `async-cheap-condition-before-await`: `MainLayout` kiểm tra sự tồn tại của `accessToken` trước khi gọi `prefetchQuery(authQueries.me())`.

---

## 4. Review Focus — 5 Failure Modes Ngầm Cần Test Kỹ

1. **Failure Mode #1 — Mất `guest_id` ngay ở lượt render RSC đầu tiên:** Nếu `proxy.ts` chỉ gắn `guest_id` vào `response.cookies` mà quên cập nhật `request.cookies` (trước khi tạo `NextResponse.next({ request })` / `handleI18nRouting`), thì `serverAdapter` trong lượt tải trang đầu tiên sẽ đọc ra `undefined`. Phải gắn vào cả `request` lẫn `response`.
2. **Failure Mode #2 — `clearTokens()` hoặc `?sessionExpired=true` xóa nhầm `guest_id`:** Khi phiên JWT hết hạn, chỉ xóa `access_token` và `refresh_token`; `guest_id` phải sống xuyên suốt 365 ngày.
3. **Failure Mode #3 — `invalidateQueries()` gọi thừa `GET /auth/me` ngay sau khi Login trong Modal:** Sau `queryClient.setQueryData(SESSION_USER_QUERY_KEY, nextUser)`, lệnh `invalidateQueries` phải loại trừ `SESSION_USER_QUERY_KEY` bằng `predicate` để không bắn thêm 1 request `/auth/me` trùng lặp.
4. **Failure Mode #4 — Callback điều hướng cũ (`pendingAuthAction`) bị kích hoạt nhầm:** Nếu Anonymous bấm mục Sidebar `/following` (lưu `pendingAuthAction`), sau đó bấm **Đóng Modal**, rồi lát sau gặp lỗi khác mở lại Modal và đăng nhập — nếu lúc bấm Đóng không xóa `pendingAuthAction = null` thì app sẽ tự nhảy sang `/following` ngoài ý muốn! Phải xóa sạch `pendingAuthAction` cả khi Đóng Modal lẫn khi đổi tài khoản `A -> B`.
5. **Failure Mode #5 — Bão `401` đồng thời trên trang `private` & Lỗi mạng khi xóa Ghost Cookie:** Phải có cờ `isRedirectingToLogin` để `window.location.assign` chỉ gọi đúng 1 lần, và bọc `try/catch` mềm quanh `clearSessionCookiesAction()` để nút Đóng Modal không bao giờ bị treo khi rớt mạng.

---

## 5. Task Breakdown (TDD Cycle)

### Task 01: `guest_id` Cookie 0ms tại `src/proxy.ts`, Ưu tiên Header ở `serverAdapter` & Gọn Hóa Endpoints

- [x] **Step 1: Write failing tests**
  - Cập nhật `tests/constants/constants.test.ts` kiểm tra `COOKIE_KEYS.GUEST_ID === "guest_id"` và `COOKIE_MAX_AGE.GUEST === 31536000`.
  - Tạo `tests/proxy/guest-id.test.ts`:
    - Request chưa có `guest_id` $\rightarrow$ response có `Set-Cookie: guest_id=<uuid>` và `request` chuyển tiếp có sẵn `guest_id`.
    - Request đã có `guest_id` $\rightarrow$ giữ nguyên giá trị cũ, không ghi đè.
    - Request có `purpose: "prefetch"` $\rightarrow$ không sinh `guest_id`.
    - Request `/vi/login?sessionExpired=true` $\rightarrow$ xóa `access_token` & `refresh_token` nhưng **giữ nguyên `guest_id`**.
  - Cập nhật `tests/networking/adapters/server.test.ts`:
    - Khi có `accessToken` $\rightarrow$ gắn `Authorization: Bearer <token>` và **không** gắn `x-guest-id`.
    - Khi không có `accessToken` nhưng có cookie `guest_id` $\rightarrow$ gắn `x-guest-id: <guest_id>`.
- [x] **Step 2: Run → verify FAIL**
  - Chạy `./node_modules/.bin/vitest run tests/constants/constants.test.ts tests/proxy/guest-id.test.ts tests/networking/adapters/server.test.ts` — xác nhận FAIL.
- [x] **Step 3: Write minimal implementation**
  - **`src/constants/cookies.ts`**:
    ```ts
    export const COOKIE_KEYS = {
      ACCESS_TOKEN: "access_token",
      REFRESH_TOKEN: "refresh_token",
      GUEST_ID: "guest_id",
      SPLASH: "trendify_splash",
      THEME: "trendify_theme",
    } as const;
    // ...
    export const COOKIE_MAX_AGE = {
      ACCESS: 60 * 60 * 3 - 60 * 2,
      REFRESH: 60 * 60 * 24 * 30,
      GUEST: 60 * 60 * 24 * 365,
      THEME: 60 * 60 * 24 * 365,
    } as const;
    ```
  - **`src/networking/constants.ts`**: thêm `AUTH_REFRESH_ENDPOINT = "/auth/refresh"` và `GUEST_ID: "x-guest-id"` vào `NETWORK_HEADERS`.
  - **`src/networking/refresh.ts`**: thay `AUTH_ENDPOINTS.REFRESH` bằng `AUTH_REFRESH_ENDPOINT` (bỏ import `@/modules/auth`).
  - Xóa `src/modules/auth/constants/endpoints.ts`, gỡ export ở `src/modules/auth/constants/index.ts`, viết trực tiếp `/auth/login`, `/auth/register`, `/auth/logout` trong `src/modules/auth/services/api.ts`.
  - **`src/proxy.ts`**: bổ sung `ensureGuestId(request)` sinh UUID (khi thiếu `guest_id` và không phải prefetch), cập nhật `request.cookies.set(COOKIE_KEYS.GUEST_ID, newGuestId)` trước khi xử lý route và `setServerCookie(COOKIE_KEYS.GUEST_ID, newGuestId, { maxAge: COOKIE_MAX_AGE.GUEST }, response.cookies)` trước khi trả response.
  - **`src/networking/adapters/server.ts`**:
    ```ts
    if (!headers.has(NETWORK_HEADERS.AUTHORIZATION)) {
      const { accessToken } = await getTokens();
      if (accessToken) {
        headers.set(NETWORK_HEADERS.AUTHORIZATION, `Bearer ${accessToken}`);
      } else if (!headers.has(NETWORK_HEADERS.GUEST_ID)) {
        const guestId = await getServerCookie(COOKIE_KEYS.GUEST_ID);
        if (guestId) {
          headers.set(NETWORK_HEADERS.GUEST_ID, guestId);
        }
      }
    }
    ```
- [x] **Step 4: Run → verify PASS**
  - Chạy `./node_modules/.bin/vitest run tests/constants/ tests/proxy/ tests/networking/` & `./node_modules/.bin/tsc --noEmit`.
- [x] **Step 5: Commit**

---

### Task 02: Boolean `useSystemStore` (`isAuthDialogOpen`) & Route-Aware Browser Adapter

- [x] **Step 1: Write failing tests**
  - Cập nhật `tests/store/system.test.ts`: test `isAuthDialogOpen = false`, `openAuthDialog()`, `closeAuthDialog()` idempotent (không phát sự kiện thừa khi gọi trùng), và `resetAllSessionStores()`.
  - Cập nhật `tests/networking/adapters/browser.test.ts` & `tests/integration/react-query-hydration.test.tsx`:
    - Route `private` (`/en/following`) & unknown route (`/en/settings` — fail-closed) gặp `401` $\rightarrow$ xóa sạch cache + Zustand ngay lập tức & redirect về `/en/login?callbackUrl=...&sessionExpired=true`.
    - Route `public` (`/en`) gặp `401` $\rightarrow$ **Deferred Clear** (giữ nguyên React Query cache & Zustand draft), bật `isAuthDialogOpen = true`, không redirect.
    - Route `guest` (`/en/login`) gặp `401` $\rightarrow$ xóa client state, không mở dialog, không redirect lặp.
    - Explicit override `expiredAction: "dialog" | "redirect"` & chống bão 3 lỗi `401` đồng thời (`assign` chỉ gọi 1 lần).
- [x] **Step 2: Run → verify FAIL**
  - Chạy `./node_modules/.bin/vitest run tests/store/system.test.ts tests/networking/adapters/browser.test.ts tests/integration/react-query-hydration.test.tsx` — xác nhận FAIL.
- [x] **Step 3: Write minimal implementation**
  - **`src/constants/query-client.ts`**: thêm `export const SESSION_USER_QUERY_KEY = ["auth", "me"] as const;`.
  - **`src/store/system.ts`**:
    ```ts
    import { createAppStore } from "./createStore";

    export interface ISystemStore {
      isAuthDialogOpen: boolean;
      openAuthDialog: () => void;
      closeAuthDialog: () => void;
    }

    export const useSystemStore = createAppStore<ISystemStore>(
      { name: "system", resetOnLogout: true },
      (set, get) => ({
        isAuthDialogOpen: false,
        openAuthDialog: () => {
          if (get().isAuthDialogOpen) return;
          set({ isAuthDialogOpen: true }, false, "system/openAuthDialog");
        },
        closeAuthDialog: () => {
          if (!get().isAuthDialogOpen) return;
          set({ isAuthDialogOpen: false }, false, "system/closeAuthDialog");
        },
      }),
    );
    ```
  - Cập nhật ví dụ selector trong `eslint.config.mjs` & `.agents/rules/state-management.md`.
  - **`src/networking/adapters/browser.ts`** & **`src/networking/index.ts`**:
    - Biên dịch `const routeMatcher = compileRouteMatchers(getAllRoutes());` + khóa `isRedirectingToLogin` + `resetSessionExpirationGuard()`.
    - Nhánh `guest` $\rightarrow$ `clearClientSessionState()`.
    - Nhánh `public` (hoặc `expiredAction === "dialog"`) $\rightarrow$ `useSystemStore.getState().openAuthDialog()` (**không** gọi `clearClientSessionState()`).
    - Nhánh `private` / unknown (hoặc `expiredAction === "redirect"`) $\rightarrow$ khóa `isRedirectingToLogin` + `clearClientSessionState()` + `window.location.assign(loginPathname)`.
- [x] **Step 4: Run → verify PASS**
  - Chạy `./node_modules/.bin/vitest run tests/store/system.test.ts tests/networking/ tests/integration/react-query-hydration.test.tsx` & `./node_modules/.bin/tsc --noEmit`.
- [x] **Step 5: Commit**

---

### Task 03: Helper `getUserType`, `authQueries.me` (`staleTime: Infinity`), `clearSessionCookiesAction` & RSC Hydration

- [x] **Step 1: Write failing tests**
  - Tạo `tests/modules/auth/utils.test.ts`: test `getUserType(user)` trả `"standard"` khi có `user.id`, trả `"anonymous"` khi `null`/`undefined`/rỗng.
  - Tạo `tests/modules/auth/services/queries.test.ts`: verify `AUTH_QUERY_KEYS.me`, `staleTime: Infinity`, `gcTime: Infinity`, 200 $\rightarrow$ `IUser`, 401 $\rightarrow$ `null`, 500 $\rightarrow$ throw.
  - Tạo `tests/modules/auth/services/actions.test.ts` & `tests/app/main-layout.test.tsx`: verify `clearSessionCookiesAction()` gọi `clearTokens()` giữ nguyên `guest_id` & `MainLayout` Conditional Prefetch.
- [x] **Step 2: Run → verify FAIL**
  - Chạy `./node_modules/.bin/vitest run tests/modules/auth/` — xác nhận FAIL.
- [x] **Step 3: Write minimal implementation**
  - **`src/modules/auth/utils.ts`** *(export thêm tại `src/modules/auth/index.ts`)*:
    ```ts
    import type { IUser } from "./types";

    export type TUserType = "anonymous" | "standard";

    // Điểm mở rộng tập trung khi Backend thêm trường phân loại mới (status, role, isVerified...)
    export function getUserType(user: IUser | null | undefined): TUserType {
      return Boolean(user?.id) ? "standard" : "anonymous";
    }
    ```
  - **`src/modules/auth/services/api.ts`**: thêm `getMe: (options?: { signal?: AbortSignal }) => httpClient.get<IUser>("/auth/me", { ...options, skipAuthRefresh: true })`.
  - **`src/modules/auth/services/queries.ts`**:
    ```ts
    import { queryOptions } from "@tanstack/react-query";
    import { SESSION_USER_QUERY_KEY } from "@/constants/query-client";
    import { isUnauthorizedError } from "@/networking";
    import type { IUser } from "../types";
    import { authApi } from "./api";

    export const AUTH_QUERY_KEYS = {
      all: ["auth"] as const,
      me: () => SESSION_USER_QUERY_KEY,
    } as const;

    export const authQueries = {
      me: () =>
        queryOptions<IUser | null>({
          queryKey: AUTH_QUERY_KEYS.me(),
          staleTime: Infinity,
          gcTime: Infinity,
          queryFn: async ({ signal }) => {
            try {
              const response = await authApi.getMe({ signal });
              return response.data;
            } catch (error) {
              if (isUnauthorizedError(error)) return null;
              throw error;
            }
          },
        }),
    };
    ```
  - **`src/modules/auth/services/actions.ts`**:
    ```ts
    "use server";

    import { clearTokens } from "@/networking/refresh";

    export async function clearSessionCookiesAction(): Promise<void> {
      await clearTokens();
    }
    ```
  - **`src/app/[locale]/(main)/layout.tsx`**:
    ```tsx
    import React from "react";
    import { getQueryClient } from "@/config/query";
    import { SESSION_USER_QUERY_KEY } from "@/constants/query-client";
    import { AppLayout } from "@/layouts";
    import { authQueries } from "@/modules/auth/services/queries";
    import { getTokens } from "@/networking/refresh";
    import { HydrateQueryProvider } from "@/providers";

    export default async function MainLayout({ children }: { children: React.ReactNode }) {
      const queryClient = getQueryClient();
      const { accessToken } = await getTokens();

      if (accessToken) {
        await queryClient.prefetchQuery(authQueries.me());
      } else {
        queryClient.setQueryData(SESSION_USER_QUERY_KEY, null);
      }

      return (
        <HydrateQueryProvider>
          <AppLayout>{children}</AppLayout>
        </HydrateQueryProvider>
      );
    }
    ```
- [x] **Step 4: Run → verify PASS**
  - Chạy `./node_modules/.bin/vitest run tests/modules/auth/` & `./node_modules/.bin/tsc --noEmit`.
- [x] **Step 5: Commit**

---

### Task 04: Auth Client Hooks (`useCurrentUser`, `useRequireAuth`, `useAuthDialog`) & End-to-End Integration

- [x] **Step 1: Write failing tests**
  - Tạo `tests/integration/identity-and-session-lifecycle.test.tsx` kiểm thử xuyên suốt không mock nội bộ cho đủ 5 User Stories:
    - **US-01:** `proxy.ts` cấp `guest_id` + `serverAdapter` chỉ gửi `x-guest-id` khi chưa có `accessToken`.
    - **US-02:** Conditional RSC Prefetch (`!accessToken` $\rightarrow$ 0 gọi `getMe`; có `accessToken` $\rightarrow$ hydrate `IUser` tức thì).
    - **US-03:** Bão 3 lỗi `401` trên `/vi/following` (`private`) $\rightarrow$ xóa sạch cache + Zustand (cả RAM & persisted) + redirect đúng 1 lần.
    - **US-04:** `Standard User A` trên `/vi` (`public`) gặp `401` $\rightarrow$ test đủ 3 kết quả trong `useAuthDialog`: login lại `A` (giữ nháp, không invalidate lại `me`), đổi sang `B` (xóa sạch `A` & bỏ `pendingAuthAction`), bấm Đóng (xóa sạch + gọi `clearSessionCookiesAction` + chịu lỗi offline).
    - **US-05:** `Anonymous User` bấm mục Sidebar qua `useRequireAuth(() => navigate("/following"))` $\rightarrow$ mở Modal trong 0ms; nếu bấm Đóng $\rightarrow$ hủy `pendingAuthAction`, không xóa cache; nếu Login thành công $\rightarrow$ tự chạy callback `navigate("/following")`!
- [x] **Step 2: Run → verify FAIL**
  - Chạy `./node_modules/.bin/vitest run tests/integration/identity-and-session-lifecycle.test.tsx` — xác nhận FAIL.
- [x] **Step 3: Write minimal implementation**
  - Tạo **`src/modules/auth/hooks/useAuthSession.ts`** (`"use client"`, ≤ 130 dòng) & **`src/modules/auth/hooks/index.ts`** *(không re-export tại `src/modules/auth/index.ts`)*:
    - `useCurrentUser()`: bọc `useAppQuery({ ...authQueries.me(), enabled: false, select: (res) => res.data })`, trả kèm `user`, `userType = getUserType(user)` và `isAuthenticated = userType === "standard"`.
    - `useRequireAuth()`: kiểm tra `currentUser.isAuthenticated`; nếu chưa đăng nhập thì lưu `pendingAuthAction = onAuthenticated ?? null`, gọi `openAuthDialog()` và trả `false`.
    - `useAuthDialog()`: đọc `isOpen = useSystemStore((s) => s.isAuthDialogOpen)`, tính `isSessionExpired = currentUser.isAuthenticated`, thực thi trọn vẹn `handleLoginSuccess(response: IApiSuccess<IAuthResponse>)` & `handleDismiss()`.
- [x] **Step 4: Run → verify PASS**
  - Chạy `./node_modules/.bin/vitest run tests/integration/identity-and-session-lifecycle.test.tsx`
  - Chạy full kiểm tra toàn dự án: `./node_modules/.bin/tsc --noEmit`, `./node_modules/.bin/eslint`, `./node_modules/.bin/vitest run`.
- [x] **Step 5: Code Review & Tạo `verification-checklist.md` (Phase 6 & Phase 7)**
