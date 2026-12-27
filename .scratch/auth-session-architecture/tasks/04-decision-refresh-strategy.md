# Decision 04: Chiến Lược Refresh Token (Dual-Mode & Conditional Proxy Matcher)

- **Trạng thái**: ✅ Resolved (Cập nhật 2026-10-31 — Option A)
- **Ngày chốt**: 2026-10-31
- **Người chốt**: User

## 1. Thông số
- Access token trên BE: **3 giờ** (`10800`s).
- Cookie `access_token` trên Web: `maxAge` = **2 giờ 55 phút** (`10500`s — ngắn hơn 5 phút so với JWT của BE để cookie tự hết hạn trước).
- Cookie `refresh_token` trên Web: `maxAge` = **30 ngày** (`2592000`s), xoay vòng trượt mỗi lần refresh.
- Quy mô: ~300k–500k users.

## 2. Quyết định (Option A — `proxy.ts` Conditional Cookie Matcher)
1. **Một cổng Refresh duy nhất tại `src/proxy.ts` dùng chung `refreshSession()` (`src/networking/refresh.ts`)**:
   - **Cho Page Routes (SSR / Navigation)**:
     - Nếu thiếu `access_token` mà còn `refresh_token` (và **không phải** request `<Link>` prefetch `next-router-prefetch` / `purpose: prefetch`) → gọi `refreshSession(refreshToken)`.
     - Ghi cặp token mới vào cả `request.cookies` / `request.headers` (để Server Component trong cùng lượt render đọc được ngay) lẫn `response.cookies` (`Set-Cookie` về trình duyệt).
   - **Cho Client API Routes (`/api/v1/:path*`)**:
     - Sử dụng **Conditional Matcher** trong `config.matcher` của `src/proxy.ts`:
       ```ts
       {
         source: "/api/v1/:path*",
         has: [{ type: "cookie", key: "refresh_token" }],
         missing: [{ type: "cookie", key: "access_token" }],
       }
       ```
     - **99.9% thời gian (còn `access_token` hoặc là khách vãng lai)**: `proxy.ts` hoàn toàn không chạy (0ms overhead); request đi thẳng qua `next.config.ts` `rewrites()` tới BE.
     - **0.1% thời gian (treo tab > 2h55m làm mất `access_token` cookie nhưng còn `refresh_token`)**: `proxy.ts` tự động chạy trước `rewrites()`, gọi `refreshSession(refreshToken)`, cập nhật `Cookie` header gửi tiếp sang BE và đính `Set-Cookie` vào response trả về trình duyệt ngay trong 1 vòng mạng duy nhất.
2. **Phân biệt lỗi Refresh & Giữ phiên khi mạng chập chờn**:
   - Chỉ xóa cookie (`clearTokens`) khi BE trả lời rõ `401` (`REFRESH_TOKEN_INVALID`, `SESSION_REVOKED`, `TOKEN_INVALID`).
   - Nếu lỗi mạng, timeout (`REFRESH_TIMEOUT_MS = 5000ms`) hoặc BE lỗi `5xx`: **giữ nguyên cookie** để không đá hàng loạt user khỏi phiên đăng nhập khi mạng hoặc BE chập chờn.
3. **Chống Refresh đồng thời (Single-Flight + Grace Period)**:
   - Phía Next.js Server: `refreshSession()` dùng `Map<refreshToken, Promise<ITokens>>` gộp mọi request trùng trong cùng Node.js instance.
   - Phía Backend: Ân hạn xoay vòng 30 giây (`replaced_by` + `rotated_at`).
4. **Structured Audit Logging**:
   - Mỗi lần gọi `refreshSession()` đều ghi log cấu trúc (đã che token, chỉ giữ hint + kết quả + `durationMs`) để phục vụ điều tra khi có báo cáo logout bất thường.
