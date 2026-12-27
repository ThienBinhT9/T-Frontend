# Decision 08: Kế Hoạch Chuyển Đổi & Cấu Trúc File (Dual-Mode Architecture)

- **Trạng thái**: ✅ Resolved (Cập nhật 2026-10-31 — Bỏ `route.ts`, dùng `next.config.ts` `rewrites()`)
- **Ngày chốt**: 2026-10-31
- **Người chốt**: User

## 1. Quyết định phạm vi
- Effort `auth-session-architecture` thực hiện:
  1. Refactor `src/networking/` (lõi chung `http.ts` + 2 adapter `server.ts`, `browser.ts` + `refresh.ts`). *(Đã hoàn thành & pass unit tests)*
  2. Tạm gỡ React Query để làm ở effort riêng `data-fetching-react-query`. *(Đã hoàn thành & pass unit tests)*
  3. Cấu hình `rewrites()` `/api/v1/:path*` → `${API_URL}/:path*` trong `next.config.ts` (thay thế hoàn toàn Route Handler `src/app/api/v1/[...path]/route.ts`).
  4. Nâng cấp `src/proxy.ts`:
     - Tự động refresh trước khi render Page (SSR) và trước khi rewrite `/api/v1/*` (nhờ Conditional Cookie Matcher `has: refresh_token` + `missing: access_token`).
     - Bỏ qua refresh cho request `<Link>` prefetch (`next-router-prefetch` / `purpose: prefetch`).
     - Xử lý cờ `?sessionExpired=1` khi vào trang Guest (`/login`) để xóa sạch `HttpOnly` cookie, chống vòng lặp `ERR_TOO_MANY_REDIRECTS`.
     - Ghi log cấu trúc (đã che token) trong `refreshSession()`.
  5. Xây dựng `src/modules/auth/` (types, services, Server Actions `login`/`register`/`logout`, hooks `useLogin`/`useRegister`/`useLogout`).

## 2. Ngoại lệ phụ thuộc (User cho phép)
- `src/networking/refresh.ts` **được import** `@auth/constants/endpoints` (chỉ file hằng số).
- `src/networking/**` **cấm** import `@auth/services/**` hoặc `@auth/actions/**` để tránh vòng import.

## 3. Cấu trúc file

Ký hiệu: ✅ đã xong · ➕ tạo mới · ✏️ sửa · 🗑️ xóa

```text
src/
├── networking/
│   ├── constants.ts             ✅ mã lỗi auth, header, REFRESH_TIMEOUT_MS
│   ├── types.ts                 ✅ ITokens, IHttpAdapter, TExpiredAction
│   ├── response.ts              ✅ envelope { data, meta } / { error }
│   ├── http.ts                  ✅ lõi chung + chọn adapter
│   ├── adapters/
│   │   ├── index.ts             ✅ chọn serverAdapter / browserAdapter
│   │   ├── server.ts            ✏️ đính kèm ?sessionExpired=1 khi redirect /login do 401
│   │   └── browser.ts           ✏️ đính kèm ?sessionExpired=1 khi redirect /login do 401
│   ├── refresh.ts               ✏️ thêm structured audit log cho refreshSession()
│   ├── session.ts               🗑️ (đã xóa)
│   └── index.ts                 ✅
├── constants/
│   ├── cookies.ts               ✅ ACCESS = 2h55m (10500s), REFRESH = 30 ngày
│   └── query-params.ts          ✏️ thêm SESSION_EXPIRED: "sessionExpired"
├── proxy.ts                     ✏️ refresh cho Page & Conditional Matcher /api/v1/*, skip prefetch, xử lý sessionExpired=1
├── modules/auth/
│   ├── constants/endpoints.ts   ✅ AUTH_ENDPOINTS { LOGIN, REGISTER, LOGOUT, REFRESH }
│   ├── constants/index.ts       ✅ export endpoints
│   ├── types/index.ts           ➕ IUser, ILoginRequest, IRegisterRequest, IAuthResponse
│   ├── services/api.ts          ➕ authApi.login / register / logout
│   ├── actions/
│   │   ├── login.ts             ➕ "use server" loginAction
│   │   ├── register.ts          ➕ "use server" registerAction
│   │   └── logout.ts            ➕ "use server" logoutAction
│   └── hooks/
│       ├── useLogin.ts          ➕
│       ├── useRegister.ts       ➕
│       └── useLogout.ts         ➕
└── config/
    ├── env.ts                   ✅ API_URL
    └── app.ts                   ✅ serverApiUrl

next.config.ts                   ✏️ thêm rewrites() /api/v1/:path* -> ${API_URL}/:path*
```
