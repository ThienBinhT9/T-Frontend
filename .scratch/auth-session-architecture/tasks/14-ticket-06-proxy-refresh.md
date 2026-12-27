# Ticket 06: Nâng Cấp `src/proxy.ts` — Refresh Page & `/api/v1/*`, Skip Prefetch, Xử Lý `sessionExpired=1`

- **Trạng thái**: ⏳ Pending
- **Blocked by**: Ticket 05
- **Parallel with**: Ticket 07
- **Blocks**: Ticket 08
- **Effort**: Medium

## 1. Mục tiêu
Biến `src/proxy.ts` thành cổng quản lý phiên và làm mới token tập trung duy nhất cho cả Page (SSR) lẫn Client API (`/api/v1/*` khi mất `access_token` cookie), đồng thời chống vòng lặp `ERR_TOO_MANY_REDIRECTS` khi phiên bị thu hồi.

## 2. Việc cần làm
1. **`config.matcher` trong `src/proxy.ts`**:
   - Giữ matcher cho Page routes (bỏ qua `/api`, `_next/static`, `_next/image`, file tĩnh).
   - Thêm Conditional Matcher cho `/api/v1/:path*`:
     ```ts
     {
       source: "/api/v1/:path*",
       has: [{ type: "cookie", key: "refresh_token" }],
       missing: [{ type: "cookie", key: "access_token" }],
     }
     ```
2. **Xử lý nhánh `/api/v1/*` trong `proxy(request)`**:
   - Đọc `refresh_token`, chuyển tiếp `X-Forwarded-For` và `User-Agent` vào `refreshSession(refreshToken, forwardedHeaders)`.
   - Nếu thành công: cập nhật `request.cookies` + `requestHeaders` (`cookie`) truyền vào `NextResponse.next({ request: { headers: requestHeaders } })`, và gọi `setTokens(tokens, response.cookies)` để trả `Set-Cookie` về trình duyệt.
   - Nếu thất bại và `isUnauthorizedError(error)` (`401`): gọi `clearTokens(response.cookies)` và trả về HTTP `401` JSON ngay lập tức.
   - Nếu thất bại do lỗi mạng / `5xx`: giữ nguyên cookie, cho request đi tiếp.
3. **Xử lý nhánh Page Routes trong `proxy(request)`**:
   - **Cờ `sessionExpired=1`**: Nếu vào trang Guest (`/login`) và có `searchParams.get(QUERY_PARAMS_KEYS.SESSION_EXPIRED) === "1"`, gọi `clearTokens(i18nResponse.cookies)` xóa sạch 2 cookie và trả về `i18nResponse` (không redirect ngược về trang chủ).
   - **Làm mới token trước khi render**: Nếu thiếu `access_token` mà còn `refresh_token` VÀ **không phải** request `<Link>` prefetch (`purpose: prefetch` / `next-router-prefetch`):
     - Gọi `refreshSession(refreshToken, forwardedHeaders)`.
     - Thành công: cập nhật `request.cookies` (để RSC đọc ngay trong cùng lượt render) và `setTokens(tokens, response.cookies)`.
     - Thất bại do `isUnauthorizedError(error)` (`401`): xóa 2 cookie, đặt `isAuthenticated = false` (nếu là trang `private` sẽ redirect về `/login?callbackUrl=...` kèm xóa cookie trên response redirect).
     - Thất bại do lỗi mạng / `5xx`: không xóa cookie.
4. **Unit Tests**:
   - Cập nhật `tests/proxy/proxy-logic.test.ts` bao phủ đầy đủ: Page refresh (`ok` / `401` / `5xx`), skip `<Link>` prefetch, xử lý `sessionExpired=1` trên `/login`, và Conditional `/api/v1/*` refresh.

## 3. Tiêu chí nghiệm thu
- [ ] Khi còn `access_token` cookie: 0 cuộc gọi mạng phát sinh tại `proxy.ts`.
- [ ] Request prefetch (`purpose: prefetch` / `next-router-prefetch`) bỏ qua refresh.
- [ ] Vào `/login?sessionExpired=1` khi vẫn còn cookie cũ trong trình duyệt không bị đá ngược về `/` mà xóa sạch 2 cookie.
- [ ] `tsc --noEmit` = 0 lỗi; `tests/proxy/proxy-logic.test.ts` pass 100%.
