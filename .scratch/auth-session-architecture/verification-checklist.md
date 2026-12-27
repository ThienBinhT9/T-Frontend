# Verification Checklist: Auth Session & Token Handling Architecture

- **Effort Slug**: `auth-session-architecture`
- **Ngày hoàn tất**: 2026-11-01
- **Trạng thái**: ✅ **ALL PASSED (26/26 Test Suites — 98/98 Tests)**

---

## 1. Automated Quality Gates

- [x] **TypeScript (`tsc --noEmit`)**: `0` lỗi.
- [x] **Unit & Integration Tests (`vitest run`)**: `26/26` test files passed (`98/98` tests).
  - `tests/utils/cookies.test.ts` (Client Cookie Utilities)
  - `tests/networking/response.test.ts` (Envelope & Error Normalization)
  - `tests/networking/refresh.test.ts` (`getTokens`, `setTokens`, `clearTokens`, single-flight `refreshSession`, `x-request-id`)
  - `tests/networking/http.test.ts` (`createHttpClient`, retries, timeout, 401 handling)
  - `tests/networking/adapters/server.test.ts` (`serverAdapter` Bearer token, locale, `sessionExpired=true`)
  - `tests/networking/adapters/browser.test.ts` (`browserAdapter` `/api/v1` baseUrl, `sessionExpired=true`)
  - `tests/proxy/proxy-rewrite.test.ts` (`src/proxy.ts` Page & `/api/v1/*` refresh, prefetch skip, `sessionExpired=true` cleanup)
  - `tests/integration/auth-session.test.ts` (Luồng đầu-cuối: Login → RSC API → Hết hạn 2h58p tự Refresh → Thu hồi phiên 401 dọn sạch Cookie)

---

## 2. Frontend Architecture Checklist (Next.js 16)

- [x] **Cookie Configuration (`src/constants/cookies.ts`)**:
  - `COOKIE_MAX_AGE.ACCESS`: `10680` giây (**2 giờ 58 phút** — ngắn hơn 2 phút so với JWT 3 giờ của Backend).
  - `COOKIE_MAX_AGE.REFRESH`: `2592000` giây (**30 ngày**).
  - `COOKIE_OPTIONS`: `httpOnly: true`, `secure: appConfig.env === "production"`, `sameSite: "lax"`, `path: "/"`.
- [x] **Unified Cookie Utilities (`src/utils/cookies.ts` & `src/types/cookies.ts`)**:
  - Client helpers: `getClientCookie`, `setClientCookie`, `deleteClientCookie`.
  - Server helpers: `getServerCookie`, `setServerCookie`, `deleteServerCookie` sử dụng `TCookieStore` (`Pick<NextRequest["cookies"] | NextResponse["cookies"], "get" | "set" | "delete">`).
- [x] **Same-Origin Rewrite (`next.config.ts`)**:
  - Chuyển tiếp `${appConfig.apiPrefix}/:path*` (`/api/v1/:path*`) sang `${appConfig.serverApiUrl}/:path*`.
- [x] **Centralized Session Gate (`src/proxy.ts`)**:
  - Tự động làm mới token (`refreshSession`) cho cả Page routes lẫn Conditional `/api/v1/:path*` (`has: refresh_token`, `missing: access_token`).
  - Bỏ qua lệnh prefetch của `<Link>` (`purpose: prefetch` / `next-router-prefetch`).
  - Chống vòng lặp `ERR_TOO_MANY_REDIRECTS` khi nhận cờ `?sessionExpired=true`.
- [x] **Multi-Device & IP Forwarding (`src/networking/adapters/server.ts`)**:
  - Tự động chuyển tiếp `user-agent`, `x-forwarded-for`, `accept-language` từ trình duyệt sang Backend.

---

## 3. Backend Dual-Mode Checklist (Dành cho Backend khi ghép nối)

- [ ] **Dual-Mode Auth Guard**: Chấp nhận `access_token` từ `Authorization: Bearer <token>` (Server Component & Mobile) **HOẶC** `Cookie: access_token=<token>` (Client Component qua Next.js Rewrite).
- [ ] **Token Issuance Body**: Các API `/auth/login`, `/auth/register`, `/auth/refresh` trả về `{ data: { accessToken, refreshToken, ... } }`.
- [ ] **Rotation Grace Window (30 giây)**: Chấp nhận `refresh_token` vừa xoay vòng trong cửa sổ ân hạn 30 giây để chống race condition đa tiến trình.
