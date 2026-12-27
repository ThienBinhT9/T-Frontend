# ADR 0004: Kiến Trúc Auth Session & Token Handling Cho Trendify (Dual-Mode Backend)

- **Trạng thái:** Accepted (Updated 2026-10-31)
- **Ngày:** 2026-10-31
- **Supersedes:** Mục 2.2 của [ADR 0003](./0003-http-client-architecture.md)
- **Wayfinder Map:** [.scratch/auth-session-architecture/tasks/00-map.md](../../.scratch/auth-session-architecture/tasks/00-map.md)

---

## 1. Bối Cảnh

Trendify hướng tới quy mô 300k–500k người dùng, thường xuyên đăng tải ảnh/video, hỗ trợ đăng nhập đa thiết bị và mở rộng sang Mobile App trong tương lai.
Phương án trung gian BFF (`app/api/v1/[...path]/route.ts`) buộc mọi request từ Client Component phải chạy qua một tầng Node.js Route Handler chỉ để đọc cookie và gắn header `Bearer`, gây dư thừa code và tốn tài nguyên server.
Vì team làm chủ cả Frontend lẫn Backend, kiến trúc tối ưu nhất là **Dual-Mode Backend** kết hợp **Same-Origin Rewrite (`next.config.ts`)** và **Conditional Proxy Matcher (`src/proxy.ts`)**.

## 2. Các Quyết Định Kiến Trúc

### 2.1. Nguồn cấp, nơi lưu token & Dual-Mode Backend (Decision #01)
- Backend trả `{ accessToken, refreshToken, expiresIn }` (kèm `user` khi login/register) trong response body.
- Next.js Server lưu token vào **HttpOnly, Secure, SameSite=Lax, Host-Only Cookie** (`access_token`, `refresh_token`) thông qua `src/networking/refresh.ts`.
- Backend Auth Guard hỗ trợ **Dual-Mode**: đọc token từ header `Authorization: Bearer <token>` (cho Server Component & Mobile App) hoặc từ `Cookie: access_token` (cho Web Client Component).

### 2.2. Mô hình `httpClient` (Decision #02)
- Duy trì **1 `httpClient` công khai** cho toàn dự án (`src/networking/http.ts`) kết hợp **2 adapter** (`src/networking/adapters/server.ts` và `src/networking/adapters/browser.ts`).

### 2.3. Đường đi Request & Same-Origin Rewrite (Decision #03)
- **Server Component / Server Action**: gọi thẳng `${API_URL}` qua `serverAdapter`, đính kèm `Authorization: Bearer <accessToken>` đọc từ cookie.
- **Client Component**: gọi `/api/v1/*` qua `browserAdapter` → `next.config.ts` `rewrites()` chuyển tiếp thẳng sang `${API_URL}` ở tầng hạ tầng Next.js; trình duyệt tự đính kèm `Cookie: access_token` cùng origin (0ms JS overhead, không có CORS Preflight `OPTIONS`, không cần file `route.ts`).
- **Upload ảnh/video lớn (10MB–100MB)**: xin Presigned URL qua `/api/v1/*` rồi `PUT` thẳng từ trình duyệt lên Storage/CDN (S3/R2).

### 2.4. Chiến lược Refresh Token Tập Trung tại `src/proxy.ts` (Decision #04)
- Access token trên BE sống **3 giờ** (`10800`s); cookie `access_token` đặt `maxAge = 2 giờ 55 phút` (`10500`s); cookie `refresh_token` đặt `maxAge = 30 ngày` (`2592000`s).
- Mọi hoạt động làm mới token trên Web đều đi qua **`src/proxy.ts`** dùng chung hàm single-flight `refreshSession()` (`src/networking/refresh.ts`):
  1. **Page Navigation / SSR**: khi thiếu `access_token` mà còn `refresh_token` (và không phải `<Link>` prefetch), `proxy.ts` gọi `refreshSession()` rồi ghi cookie mới vào cả `request` (để RSC đọc ngay) lẫn `response` (`Set-Cookie`).
  2. **Client API (`/api/v1/:path*`)**: dùng Conditional Matcher trong `proxy.ts` (`has: refresh_token` + `missing: access_token`). Khi còn `access_token` (99.9% request), `proxy.ts` hoàn toàn không chạy. Khi hết 2h55m mất `access_token` (0.1% request), `proxy.ts` tự chạy trước `rewrites()`, làm mới token và cập nhật luôn header `Cookie` gửi sang BE kèm `Set-Cookie` về trình duyệt trong 1 vòng mạng duy nhất.
- Chỉ xóa cookie khi BE trả lỗi `401` rõ ràng (`REFRESH_TOKEN_INVALID`, `SESSION_REVOKED`, `TOKEN_INVALID`); giữ nguyên phiên khi lỗi mạng hoặc `5xx`/timeout.
- Ghi structured audit log (đã che token) cho mỗi lần refresh để phục vụ điều tra vận hành.

### 2.5. Xử lý Hết Phiên & Chống Vòng Lặp Redirect (Decision #05)
- Khi `serverAdapter` hoặc `browserAdapter` gặp `401` (ví dụ `SESSION_REVOKED` do đổi mật khẩu trên thiết bị khác khi cookie trên trình duyệt vẫn còn hạn), hệ thống chuyển hướng về `/${locale}/login?sessionExpired=1&callbackUrl=...`.
- Tại `src/proxy.ts`, khi phát hiện request vào trang Guest (`/login`) có cờ `sessionExpired=1`, `proxy.ts` gọi `clearTokens(response.cookies)` xóa sạch 2 `HttpOnly` cookie và cho phép mở trang `/login` (triệt tiêu hoàn toàn lỗi `ERR_TOO_MANY_REDIRECTS`).

### 2.6. Login / Register / Logout (Decision #06 — Updated 2026-11-23)
- Dùng **Server Actions** trong `src/modules/auth/services/actions.ts` (`loginAction`, `registerAction`, `logoutAction`, `clearSessionCookiesAction`) bọc qua `runServerAction` trả về `IApiSuccess<TData> | IApiError` (lưu/xóa `HttpOnly` Cookie trên Server, cắt bỏ token trước khi trả về trình duyệt và giữ nguyên `message`/`fieldErrors` trên Production).
- Định nghĩa cả `authQueries` (`queryOptions()`) và `authMutations` (`mutationOptions()` + `unwrapServerAction`) tại `src/modules/auth/services/query.ts`, đồng thời tách chuẩn `1 hook = 1 file use*.ts` trong `src/modules/auth/hooks/` (`useCurrentUser.ts`, `useRequireAuth.ts`, `useAuthSession.ts`, `useAuthDialog.ts` + `index.ts`).

### 2.7. Hợp đồng Đa Thiết Bị với BE (Decision #07)
- Envelope `{ data, meta? }` / `{ error: { code, message, fieldErrors?, requestId } }`.
- JWT chứa `sid` + Redis revocation list ($O(1)$).
- BE có ân hạn xoay vòng refresh token **30 giây** (`replaced_by` + `rotated_at`).

### 2.8. Kế hoạch Chuyển đổi & Cấu trúc File (Decision #08)
- Tạm gỡ React Query để hoàn thiện nền tảng Auth Session trước.
- Chi tiết cấu trúc file xem tại [08-decision-migration-and-file-structure.md](../../.scratch/auth-session-architecture/tasks/08-decision-migration-and-file-structure.md).
