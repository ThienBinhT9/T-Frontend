# Technical Specification: Auth Session & Token Handling (Dual-Mode Backend)

- **Effort Slug**: `auth-session-architecture`
- **Trạng thái**: Ready for Review (Approval Gate 2)
- **Ngày cập nhật**: 2026-10-31
- **ADR**: [ADR 0004](../../docs/adr/0004-auth-session-architecture.md) (thay thế mục 2.2 của [ADR 0003](../../docs/adr/0003-http-client-architecture.md))
- **Wayfinder Map**: [00-map.md](./tasks/00-map.md)

---

## 1. Problem Statement

- Trendify hướng tới quy mô 300k–500k người dùng, có tải ảnh/video dung lượng lớn (10MB–100MB), hỗ trợ đăng nhập đa thiết bị và mở rộng sang Mobile App trong tương lai.
- Code cũ trong `src/networking/` trộn lẫn logic Server/Browser bằng `if (isServer)` và không lưu được cookie mới khi refresh trên Server.
- Phương án trung gian BFF (`app/api/v1/[...path]/route.ts`) buộc mọi request từ Client Component phải đi qua một tầng Node.js Route Handler tùy chỉnh chỉ để đọc cookie và gắn `Bearer`, gây lặp code và tốn CPU/RAM trên Next.js server.
- Khi phiên đăng nhập bị thu hồi tức thì từ thiết bị khác (`401 SESSION_REVOKED`) trong lúc cookie trên trình duyệt vẫn còn hạn, Server Component và Client JS không tự xóa được `HttpOnly` cookie, dẫn tới nguy cơ vòng lặp redirect vô tận (`ERR_TOO_MANY_REDIRECTS`) tại `src/proxy.ts`.

## 2. Solution

- **Dual-Mode Backend + Next.js Server quản lý `HttpOnly` Cookie**:
  - Backend trả `{ accessToken, refreshToken }` trong response body khi `login` / `register` / `refresh`; Next.js Server lưu vào 2 `HttpOnly` Cookie (`access_token` 2h55m, `refresh_token` 30 ngày).
  - Backend Auth Guard chấp nhận token từ **cả 2 nguồn**: Header `Authorization: Bearer <token>` (cho Server Component & Mobile App) và `Cookie: access_token` (cho Web Client Component).
- **1 `httpClient` công khai (`src/networking/http.ts`) + 2 Adapter (`server.ts`, `browser.ts`)**:
  - `serverAdapter`: gọi thẳng `${API_URL}` kèm header `Authorization: Bearer <accessToken>` đọc từ cookie.
  - `browserAdapter`: gọi `/api/v1/*` (Same-Origin) → `next.config.ts` `rewrites()` chuyển tiếp thẳng stream sang `${API_URL}` (trình duyệt tự đính kèm `Cookie: access_token`, **không cần file `route.ts`**).
- **1 Cổng Refresh & Quản lý Phiên duy nhất tại `src/proxy.ts` + `src/networking/refresh.ts`**:
  - Tự động làm mới token trước khi render Page (SSR, bỏ qua `<Link>` prefetch) và trước khi rewrite `/api/v1/*` (nhờ Conditional Cookie Matcher chỉ chạy khi mất `access_token` mà còn `refresh_token`).
  - Xử lý cờ `?sessionExpired=1` khi vào trang Guest (`/login`) để xóa sạch 2 `HttpOnly` cookie, triệt tiêu hoàn toàn lỗi `ERR_TOO_MANY_REDIRECTS`.
- **Server Actions & Hooks** trong `src/modules/auth/` cho `login`, `register`, `logout`.

## 3. User Stories

### Người dùng cuối
- **US-01**: Tôi dùng ứng dụng liên tục nhiều giờ mà không bị đăng xuất bất ngờ; khi `access_token` hết hạn sau 2h55m, hệ thống tự làm mới ngầm cho cả chuyển trang lẫn thao tác nút bấm (`Like`, `Comment`...).
- **US-02**: Tôi mở hoặc F5 một trang cần đăng nhập sau hơn 3 giờ không dùng, trang vẫn hiển thị đúng dữ liệu cá nhân mà không bị trắng/đen màn hình.
- **US-03**: Khi mạng chập chờn hoặc Backend tạm thời quá tải (`5xx` / timeout) đúng lúc làm mới token, tôi không bị đá văng khỏi phiên đăng nhập.
- **US-04**: Khi tôi đổi mật khẩu hoặc bấm *"Đăng xuất khỏi thiết bị khác"* trên điện thoại, phiên trên Web lập tức bị thu hồi và đưa tôi về trang `/login` sạch sẽ (không bị treo lặp redirect).
- **US-05**: Khi tôi chủ động bấm đăng xuất, toàn bộ cookie và dữ liệu cache của phiên cũ được xóa sạch.

### Lập trình viên (DX)
- **US-06**: Tôi viết hàm gọi API đúng 1 lần trong `services/api.ts` bằng `httpClient`, dùng được ở cả Server Component, Server Action lẫn Client Component mà không cần quan tâm tới token hay môi trường.
- **US-07**: Tôi không phải duy trì bất kỳ Route Handler proxy (`route.ts`) nào cho `/api/v1/*`.
- **US-08**: Module `auth` cung cấp sẵn `loginAction`, `registerAction`, `logoutAction` và `useLogin`, `useRegister`, `useLogout`.

## 4. Implementation Decisions

### 4.1. Module Dependency Map
```mermaid
flowchart TD
    Pages["app/[locale]/**/page.tsx (RSC)"]
    Client["Client Components"]
    AuthHooks["modules/auth/hooks/*"]
    AuthActions["modules/auth/actions/* (use server)"]
    AuthServices["modules/auth/services/api.ts"]
    AuthConst["modules/auth/constants/endpoints.ts"]
    NextRewrites["next.config.ts rewrites (/api/v1/*)"]
    Proxy["src/proxy.ts"]
    Net["src/networking (http.ts + adapters + refresh.ts)"]
    BE["Backend API (Dual-Mode: Bearer + Cookie)"]

    Pages --> AuthServices
    Pages --> Net
    Client --> AuthHooks
    Client -->|"browserAdapter (/api/v1/*)"| NextRewrites
    NextRewrites -->|"Cookie: access_token"| BE
    AuthHooks --> AuthActions
    AuthHooks --> Net
    AuthActions --> AuthServices
    AuthActions --> Net
    AuthServices --> Net
    Proxy -->|"refreshSession / clearTokens"| Net
    Net -->|"serverAdapter (Bearer)"| BE
    Net -->|"ngoại lệ: chỉ hằng số"| AuthConst
```
- **Quy tắc phụ thuộc**: `src/networking/**` chỉ được phép import hằng số từ `@auth/constants/endpoints`. Cấm tuyệt đối import `@auth/services/**` hoặc `@auth/actions/**` để tránh circular dependency.

### 4.2. Hợp đồng API với Backend (Dual-Mode Contract)
| API | Request | Response |
|---|---|---|
| `POST /auth/login` | `{ email, password }` | `{ data: { accessToken, refreshToken, expiresIn?, user } }` |
| `POST /auth/register` | `IRegisterRequest` | `{ data: { accessToken, refreshToken, expiresIn?, user } }` |
| `POST /auth/refresh` | `{ refreshToken }` | `{ data: { accessToken, refreshToken, expiresIn? } }` |
| `POST /auth/logout` | `{ refreshToken }` + Auth | `204` hoặc `{ data: null }` |
| Các API khác | `Authorization: Bearer <token>` **HOẶC** `Cookie: access_token=<token>` | `{ data, meta? }` hoặc `{ error: { code, message, fieldErrors?, requestId } }` |

- **Mã lỗi `401` (`AUTH_ERROR_CODES`)**: `TOKEN_EXPIRED`, `TOKEN_INVALID`, `SESSION_REVOKED`, `REFRESH_TOKEN_INVALID`.
- **Bảo vệ Race Condition trên BE**: Ân hạn xoay vòng 30 giây (`replaced_by` + `rotated_at`).

### 4.3. Cấu hình Cookie (`src/constants/cookies.ts` & `src/types/cookies.ts`)
| Cookie Key | `maxAge` | Thuộc tính |
|---|---|---|
| `access_token` | `10500`s (**2 giờ 55 phút** — ngắn hơn 5 phút so với 3h của BE) | `httpOnly: true`, `secure: isProd`, `sameSite: "lax"`, `path: "/"` |
| `refresh_token` | `2592000`s (**30 ngày** — đặt lại mỗi lần refresh) | `httpOnly: true`, `secure: isProd`, `sameSite: "lax"`, `path: "/"` |

### 4.4. Shared & Module Types
- **`src/types/cookies.ts`**: `TCookieKey`, `ICookieOptions`, `ICookieStore`.
- **`src/networking/types.ts`**: `ITokens`, `IHttpAdapter`, `IHttpRequestOptions`, `TExpiredAction`, `IApiResponse<T>`, `IApiErrorResponse`.
- **`src/modules/auth/types/index.ts`**: `IUser`, `ILoginRequest`, `IRegisterRequest`, `ILogoutRequest`, `IAuthResponse`, `IAuthActionState`.

### 4.5. Hành vi Chi tiết từng Thành phần

1. **`src/networking/refresh.ts`** *(Đã có lõi, bổ sung structured audit log)*:
   - `getTokens(cookieStore?)`, `setTokens(tokens, cookieStore?)`, `clearTokens(cookieStore?)`.
   - `refreshSession(refreshToken, forwardedHeaders?)`:
     - Gộp các yêu cầu refresh trùng `refreshToken` trong cùng Node.js instance bằng `inflightRefreshes = new Map<string, Promise<ITokens>>()`.
     - Timeout `REFRESH_TIMEOUT_MS = 5000`ms.
     - Ghi log cấu trúc (che `refreshToken`, chỉ giữ 4 ký tự cuối làm `tokenHint`, `durationMs`, và trạng thái `success` / `unauthorized` / `transient_error`) để phục vụ điều tra vận hành mà vẫn tuân thủ `.agents/rules/security.md`.
     - Chuẩn hóa mọi lỗi qua `normalizeError()` thành `AppApiError`.

2. **`src/networking/adapters/server.ts` & `browser.ts`** *(Đã có lõi, bổ sung `sessionExpired=1`)*:
   - `serverAdapter.onUnauthorized`: thử `await clearTokens()` (thành công nếu đang chạy trong Server Action; bỏ qua nếu đang trong RSC), sau đó gọi `redirect({ href: { pathname: ROUTER_REDIRECTS.unauthenticated, query: { [QUERY_PARAMS_KEYS.SESSION_EXPIRED]: "1" } }, locale })`.
   - `browserAdapter.onUnauthorized` → `handleSessionExpired`: xóa client state/cache, sau đó điều hướng về `/${locale}/login?sessionExpired=1&callbackUrl=...` (hoặc mở dialog nếu `action === "dialog"`).

3. **`next.config.ts`**:
   - Khai báo `async rewrites()` chuyển tiếp `/api/v1/:path*` → `${appConfig.serverApiUrl}/:path*`.

4. **`src/proxy.ts`**:
   - **`config.matcher`**:
     1. Page matcher: `"/((?!api|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\..*).*)"`
     2. Conditional Client API matcher:
        ```ts
        {
          source: "/api/v1/:path*",
          has: [{ type: "cookie", key: "refresh_token" }],
          missing: [{ type: "cookie", key: "access_token" }],
        }
        ```
   - **Nhánh 1 — Request `/api/v1/*` (chỉ vào đây khi mất `access_token` mà còn `refresh_token`)**:
     - Gọi `refreshSession(refreshToken, forwardedHeaders)`.
     - Nếu thành công: cập nhật `request.cookies.set(COOKIE_KEYS.ACCESS_TOKEN, tokens.accessToken)` + truyền `requestHeaders` (`cookie: request.cookies.toString()`) vào `NextResponse.next({ request: { headers: requestHeaders } })` để tầng `rewrites()` gửi cookie mới sang BE; đồng thời gọi `setTokens(tokens, response.cookies)` để trả `Set-Cookie` về trình duyệt.
     - Nếu thất bại và `isUnauthorizedError(error)` (`401`): gọi `clearTokens(response.cookies)` và trả ngay `NextResponse.json({ error: { code: error.code, message: error.message } }, { status: 401 })`.
     - Nếu thất bại do lỗi mạng / `5xx`: giữ nguyên cookie (không xóa) và cho đi tiếp `NextResponse.next()`.
   - **Nhánh 2 — Request Page Routes**:
     - **Xử lý cờ `sessionExpired=1` trên trang Guest (`/login`)**: Nếu `currentRoute?.access === "guest"` và `request.nextUrl.searchParams.get(QUERY_PARAMS_KEYS.SESSION_EXPIRED) === "1"`, gọi `clearTokens(i18nResponse.cookies)` và trả về `i18nResponse` ngay lập tức (không redirect ngược về trang chủ).
     - **Làm mới token trước khi render**: Nếu thiếu `access_token` mà còn `refresh_token` VÀ **không phải** request prefetch (`request.headers.get("purpose") === "prefetch"` hoặc `request.headers.has("next-router-prefetch")`):
       - Gọi `refreshSession(refreshToken, forwardedHeaders)`.
       - Thành công: cập nhật `request.cookies` (kèm header `cookie` cho `handleI18nRouting`) và `setTokens(tokens, response.cookies)`.
       - Thất bại do `isUnauthorizedError(error)` (`401`): gọi `clearTokens(response.cookies)` và coi `isAuthenticated = false` (nếu là trang `private` sẽ redirect về `/login?callbackUrl=...` kèm `clearTokens` trên redirect response).
       - Thất bại do lỗi mạng / `5xx`: giữ nguyên cookie.

5. **`src/modules/auth/`**:
   - `types/index.ts`: `IUser`, `ILoginRequest`, `IRegisterRequest`, `ILogoutRequest`, `IAuthResponse`, `IAuthActionState`.
   - `services/api.ts`: `authApi.login`, `authApi.register`, `authApi.logout`.
   - `actions/login.ts`, `actions/register.ts`, `actions/logout.ts` (`"use server"`): gọi `authApi`, lưu/xóa cookie qua `setTokens`/`clearTokens`, chuyển tiếp `X-Forwarded-For` & `User-Agent`, trả `{ user }` (không bao giờ trả token về client).
   - `hooks/useLogin.ts`, `hooks/useRegister.ts`, `hooks/useLogout.ts`.

### 4.6. Decisions Reference
[01](./tasks/01-decision-token-issuance-and-storage.md) · [02](./tasks/02-decision-http-client-model.md) · [03](./tasks/03-decision-request-topology.md) · [04](./tasks/04-decision-refresh-strategy.md) · [05](./tasks/05-decision-session-expiry.md) · [06](./tasks/06-decision-auth-actions-and-effects.md) · [07](./tasks/07-questionnaire-backend.md) · [08](./tasks/08-decision-migration-and-file-structure.md)

## 5. Testing Decisions

Tuân thủ `.agents/rules/testing.md` (mirror `src/` trong `tests/`, mock ở biên mạng):

| Seam | File test | Trạng thái / Nội dung |
|---|---|---|
| Response | `tests/networking/response.test.ts` | ✅ Đã pass — Envelope `{ data, meta }` / `{ error }`, 4 mã lỗi auth |
| Refresh & Tokens | `tests/networking/refresh.test.ts` | ✏️ Đã pass lõi — Bổ sung test structured audit log khi refresh |
| Lõi & Adapter | `tests/networking/http.test.ts`, `tests/networking/adapters/{server,browser}.test.ts` | ✏️ Đã pass lõi — Cập nhật kiểm tra query `sessionExpired=1` khi `401` |
| Proxy | `tests/proxy/proxy-logic.test.ts` | ✏️ Refresh cho Page & `/api/v1/*`, skip prefetch, xử lý `sessionExpired=1`, `401` vs `5xx` |
| Auth Actions & Service | `tests/modules/auth/actions.test.ts` | ➕ Login / Register lưu cookie & trả `user`; Logout luôn xóa cookie |
| Integration | `tests/integration/auth-session.test.ts` | ➕ Luồng đầu-cuối: Login → gọi API → hết hạn 2h55m → Proxy tự refresh → bị thu hồi `SESSION_REVOKED` → dọn cookie tại `/login?sessionExpired=1` |
