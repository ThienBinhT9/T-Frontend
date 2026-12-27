# Security, Cookie Identity Lifecycle & Authentication

Quy chuẩn bảo mật ứng dụng, vòng đời định danh kép (`guest_id` + HttpOnly JWT), xử lý phiên hết hạn `401`, chống XSS/Open Redirect và che dấu dữ liệu nhạy cảm cho dự án Trendify (~500,000 MAU).
Tham chiếu: `docs/adr/0008-identity-tiers-and-session-lifecycle.md`, `docs/CONTEXT.md`, `src/constants/cookies.ts` và `src/proxy.ts`.

---

## 1. Kiến Trúc Định Danh Kép & HttpOnly Cookie (`guest_id` + JWT)

1. **Hai tầng định danh xuyên suốt:**
   - **`Anonymous User` (Khách chưa đăng nhập):** Được cấp tự động cookie `guest_id` tại `src/proxy.ts` (`0ms` overhead, không chặn trang) để duy trì giỏ hàng tạm và cá nhân hóa cơ bản.
   - **`Standard User` (Đã đăng nhập):** Định danh bằng cặp `access_token` và `refresh_token` lưu trong **HttpOnly, Secure, SameSite=Lax cookies** (`src/constants/cookies.ts`).
2. **Tuyệt đối không lộ Token cho Client JavaScript:**
   - Client JS **KHÔNG BAO GIỜ** được đọc, giữ hoặc lưu trữ raw JWT dưới bất kỳ hình thức nào (`localStorage`, `sessionStorage`, `document.cookie` hay biến bộ nhớ trên trình duyệt) nhằm triệt tiêu hoàn toàn nguy cơ đánh cắp phiên qua XSS.
   - Trình duyệt tự động đính kèm cookie qua BFF `/api/*` (`credentials: "include"`); trên Server, `serverAdapter` tự động đọc và làm mới token.

```text
❌ CẤM: localStorage.setItem("token", accessToken) hoặc trả raw JWT về cho Client JS tự gắn header
✅ CHUẨN: Quản lý 100% qua HttpOnly Cookie Jar giữa Server Actions / Proxy và trình duyệt
```

---

## 2. Xử Lý Hết Hạn Phiên (`401`), Step-Up Auth & Rate Limiting (`HTTP 429`)

1. **Phân nhánh `401` theo tầng Route & Chống bão Refresh (`Flood Guard`):**
   - Khi nhiều request cùng gặp `401`, `browserAdapter` gom về 1 luồng xử lý duy nhất.
   - Trên route `"public"`: Bật **Auth Dialog ngay tại chỗ** kèm cơ chế `Deferred Clear` (không tải lại trang, bảo toàn nguyên vẹn nội dung bài viết/bình luận nháp người dùng đang nhập).
   - Trên route `"private"`: Gọi `resetAllSessionStores()` dọn sạch dữ liệu phiên cũ và chuyển hướng về `/login?callbackUrl=...&sessionExpired=true`.
2. **Xác thực Bước 2 (`Step-Up Auth`):**
   - Các thao tác nhạy cảm (đổi mật khẩu, xóa tài khoản, thanh toán đơn hàng giá trị cao) yêu cầu vượt qua thử thách xác thực bước 2 (`isStepUpRequiredError`) theo `docs/CONTEXT.md`.
3. **Tôn trọng giới hạn tải (`HTTP 429`):**
   - Khi gặp `isRateLimitError(error)`, tuyệt đối không tự động retry dồn dập; tôn trọng thời gian chờ `Retry-After` và phản hồi rõ cho người dùng.

---

## 3. Kiểm Chứng Đầu Vào, Chống XSS & Chống Open Redirect

1. **Zero-Trust Input Boundary:** Validation trên Client chỉ phục vụ UX; mọi `"use server"` Actions và Route Handlers phải xác thực độc lập bằng Zod v4 schema (chi tiết tại [networking-and-query.md](./networking-and-query.md)).
2. **Chống XSS trên Nội dung Người dùng (UGC):**
   - **CẤM** dùng `dangerouslySetInnerHTML` cho bất kỳ dữ liệu nào từ người dùng hoặc API (Post, Bio, Listing description, Messenger). Ngoại lệ chuỗi tĩnh duy nhất toàn dự án là `<ThemeScript />`.
3. **Chống Open Redirect (`resolveSafeCallbackUrl`):**
   - Mọi URL chuyển hướng sau đăng nhập (`callbackUrl`) bắt buộc đi qua hàm `resolveSafeCallbackUrl` tại `src/modules/auth/utils/index.ts` (chặn đường dẫn ngoài `//evil.com`, ký tự `\` và vòng lặp quay lại các route `guest` như `/login`, `/register`).

---

## 4. Che Dấu Dữ Liệu Nhạy Cảm (Log Redaction & Server Secrets)

- **CẤM** in `access_token`, `refresh_token`, `cookie`, `password`, `otp` hoặc PII (email, số điện thoại, địa chỉ, thẻ thanh toán) ra `console.*` hoặc hệ thống log/telemetry — kể cả khi gắn đầu đo tạm `[DEBUG-xxxx]` lúc chẩn đoán lỗi.
- Không bao giờ gắn tiền tố `NEXT_PUBLIC_*` cho khóa bí mật nội bộ của Server.
