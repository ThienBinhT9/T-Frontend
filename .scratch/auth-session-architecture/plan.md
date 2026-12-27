# Implementation Plan: Auth Session & Token Handling (Dual-Mode Backend)

- **Effort Slug**: `auth-session-architecture`
- **Spec**: [spec.md](./spec.md)
- **ADR**: [ADR 0004](../../docs/adr/0004-auth-session-architecture.md)
- **Ngày cập nhật**: 2026-10-31

---

## 1. Global Constraints
- **Tech Stack**: Next.js `16.3.8`, React `19.2.8`, TypeScript `5`, `next-intl` `4.8.3`, `zod` `4.3.6`, `vitest` `4.1.0`.
- **Navigation Rule**: Cấm import `next/link` hoặc `next-intl/navigation` trực tiếp ngoài `src/utils/navigation.ts`; mọi redirect trên server (`redirect`) và tạo URL trên client (`getPathname`) phải import từ `@/utils/navigation`.
- **Module Boundary**: `src/networking/**` chỉ được import hằng số từ `@/modules/auth` (`AUTH_ENDPOINTS`). Cấm import `@/modules/auth/services/**` hoặc `@/modules/auth/actions/**`.
- **Security**: Tuyệt đối không log raw `accessToken` hay `refreshToken` ra console/log; chỉ log `tokenHint` (4 ký tự cuối).

---

## 2. Tổng Quan Các Task

- ✅ **Task 01**: Prototype chọn adapter Server / Browser — **Đã hoàn thành**
- ✅ **Task 02**: Gỡ React Query & cập nhật `COOKIE_MAX_AGE` (2h58m / 30d), `API_URL` — **Đã hoàn thành**
- ✅ **Task 03**: Nền tảng `src/networking/` (`constants.ts`, `types.ts`, `response.ts`, `refresh.ts`) & `AUTH_ENDPOINTS` — **Đã hoàn thành**
- ✅ **Task 04**: `httpClient` lõi (`http.ts`) + 2 Adapter (`server.ts`, `browser.ts`) — **Đã hoàn thành**
- ✅ **Task 05**: Cấu hình `next.config.ts` `rewrites()`, Unified Cookie Utilities (`src/utils/cookies.ts`) và Cờ `sessionExpired=true` — **Đã hoàn thành**
- ✅ **Task 06**: Nâng cấp `src/proxy.ts` — Refresh cho Page & Conditional Matcher `/api/v1/*`, Skip Prefetch, Xử lý `sessionExpired=true` — **Đã hoàn thành**
- ✅ **Task 07**: Xây dựng `src/modules/auth/` (`types/index.ts`, `services/api.ts`, `index.ts`) — **Đã hoàn thành**
- ✅ **Task 08**: Integration Test (`tests/integration/auth-session.test.ts`), Đồng bộ Tài liệu & Verification Checklist — **Đã hoàn thành (98/98 tests pass)**

---

## 3. Chi Tiết Triển Khai Từ Task 05 → Task 08

### Task 05: Same-Origin `rewrites()`, Audit Log cho `refreshSession()` & Cờ `sessionExpired=1`

1. **`next.config.ts`**:
   - Thêm `async rewrites()` chuyển tiếp `/api/v1/:path*` → `${appConfig.serverApiUrl}/:path*`.
2. **`src/constants/query-params.ts`**:
   - Thêm `SESSION_EXPIRED: "sessionExpired"`.
3. **`src/networking/adapters/server.ts` & `src/networking/adapters/browser.ts`**:
   - Đính kèm `[QUERY_PARAMS_KEYS.SESSION_EXPIRED]: "1"` vào query khi điều hướng về `ROUTER_REDIRECTS.unauthenticated` (`/login`).
4. **`src/networking/refresh.ts`**:
   - Thêm hàm `getTokenHint(token: string)` (trả về `"***" + token.slice(-4)`).
   - Ghi structured log trong `handleRefreshSession` khi refresh thành công hoặc thất bại (`refreshId`, `tokenHint`, `durationMs`, `status`).
5. **Unit Tests**:
   - Cập nhật `tests/networking/adapters/server.test.ts`, `tests/networking/adapters/browser.test.ts`, `tests/networking/refresh.test.ts`.

---

### Task 06: Nâng Cấp `src/proxy.ts`

1. **Cập nhật `src/proxy.ts`**:
   - Biến `proxy(request: NextRequest)` thành `async function proxy(request: NextRequest)`.
   - Khai báo `config.matcher` gồm Page matcher và Conditional `/api/v1/:path*` matcher (`has: refresh_token`, `missing: access_token`).
   - Nhánh `/api/v1/*`: gọi `refreshSession()`, nếu thành công cập nhật `request` header `cookie` và `response` `Set-Cookie`; nếu `401` xóa cookie và trả `401` JSON; nếu lỗi mạng/`5xx` giữ nguyên cookie.
   - Nhánh Page routes:
     - Xử lý cờ `sessionExpired=1` trên trang Guest (`/login`): xóa sạch 2 cookie và mở trang `/login`.
     - Bỏ qua refresh nếu là request prefetch (`purpose: prefetch` hoặc `next-router-prefetch`).
     - Nếu thiếu `access_token` mà còn `refresh_token`: gọi `refreshSession()`, cập nhật `request.cookies` (để RSC đọc ngay) + `response.cookies`.
2. **Unit Tests**:
   - Cập nhật `tests/proxy/proxy-logic.test.ts`.

---

### Task 07: Module Auth (`src/modules/auth/`)

1. **`src/modules/auth/types/index.ts`**: `IUser`, `ILoginRequest`, `IRegisterRequest`, `ILogoutRequest`, `IAuthResponse`, `IAuthActionState`.
2. **`src/modules/auth/services/api.ts`**: `authApi.login`, `authApi.register`, `authApi.logout`.
3. **`src/modules/auth/actions/`**: `login.ts`, `register.ts`, `logout.ts` (`"use server"`).
4. **`src/modules/auth/hooks/`**: `useLogin.ts`, `useRegister.ts`, `useLogout.ts`.
5. **Unit Tests**: `tests/modules/auth/actions.test.ts`.

---

### Task 08: Integration Test, Tài Liệu & Bàn Giao

1. **`tests/integration/auth-session.test.ts`**: Kiểm chứng toàn luồng.
2. **Đồng bộ tài liệu & tạo `verification-checklist.md`**.

---

## 4. Review Focus (5 Failure Modes Đã Kiểm Soát)
1. **Infinite Redirect Loop (`ERR_TOO_MANY_REDIRECTS`)**: Đã khóa bằng cờ `sessionExpired=1` để `proxy.ts` xóa sạch cookie khi vào `/login`.
2. **Prefetch Storm**: Đã khóa bằng kiểm tra header `purpose: prefetch` / `next-router-prefetch` trong `proxy.ts`.
3. **Concurrent Refresh Race Condition**: Đã khóa bằng 2 lớp (`inflightRefreshes` Map trên Next.js + ân hạn 30 giây trên BE).
4. **Mass Logout khi BE chập chờn**: Chỉ gọi `clearTokens()` khi `isUnauthorizedError(error)` (`401`); giữ nguyên phiên khi timeout / `5xx`.
5. **Server Component đọc cookie cũ sau khi `proxy.ts` vừa refresh**: Đã khóa bằng cách cập nhật cả `request.cookies` / `requestHeaders` (`NextResponse.next({ request: { headers } })`) lẫn `response.cookies`.
