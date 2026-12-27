# Decision 02: Mô hình Đồng Bộ Cookie & Cơ Chế Silent Token Refresh (`401`)

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-10-14

## 1. Bối cảnh & Vấn đề
Dự án sử dụng HTTP-only Cookie cho `access_token` (15 phút) và `refresh_token` (7 ngày), đồng thời kiểm tra trạng thái đăng nhập tại `src/proxy.ts` (Next.js Server). Cần giải quyết 2 bài toán thực tế:
1. **Đồng bộ Cookie Domain trên mọi môi trường (đặc biệt là `localhost:3000`)**: Nếu trình duyệt tại `http://localhost:3000` gọi trực tiếp sang domain Backend từ xa (`https://api-dev...`), trình duyệt sẽ lưu Cookie vào domain của Backend chứ không gửi lên `localhost:3000`, khiến `src/proxy.ts` không đọc được Cookie và đá user về `/login`.
2. **Xử lý khi `access_token` hết hạn sau 15 phút (`401 Unauthorized`)**: Cần tự động xin cấp lại `access_token` mới bằng `refresh_token` mà không làm chậm tốc độ chuyển trang ở Middleware (`proxy.ts` giữ nguyên 0ms) và chống gọi `/auth/refresh` trùng lặp khi nhiều API cùng bị `401` một lúc (Race Condition).

## 2. Các phương án đã cân nhắc
- **Option A (Selected)**: Dùng Next.js Rewrite (`/api/v1/*` → `NEXT_PUBLIC_API_URL`) cho Browser để đồng bộ Same-Origin Cookie + Single-Flight Silent Refresh & Auto-Replay bên trong `httpClient` (giữ `proxy.ts` 0ms).
- **Option B**: Gọi thẳng Cross-Origin từ Browser và không tự động replay khi gặp `401`.
- **Option C**: Chạy timer định kỳ (`setInterval`) ở trình duyệt để refresh token ngầm.

## 3. Quyết định đã chọn
Chọn **Option A**:
1. **Same-Origin Rewrite cho Browser**:
   - Ở trình duyệt, `httpClient` gọi qua prefix `/api/v1/*` (được Next.js `rewrites` chuyển tiếp sang `NEXT_PUBLIC_API_URL`). Nhờ đó Cookie luôn thuộc về cùng tên miền với ứng dụng Next.js, cả `src/proxy.ts`, Server Components lẫn Backend đều đọc được Cookie trên cả `localhost:3000` và Production mà không bao giờ vướng lỗi lệch domain hay CORS.
   - Ở Server (RSC / Server Actions), `httpClient` gọi thẳng `NEXT_PUBLIC_API_URL` kèm header `Cookie` được forward sang.
2. **Single-Flight Silent Refresh trong `httpClient` (Giữ `proxy.ts` 0ms)**:
   - Không gọi mạng refresh token trong `src/proxy.ts` để đảm bảo chuyển trang tức thì (0ms latency).
   - Khi request trong `httpClient` gặp `401`, kích hoạt khóa **Single-Flight Mutex (`refreshPromise`)**: gộp tất cả các request đang bị `401` lại, chỉ gọi `/auth/refresh` đúng **1 lần duy nhất**.
   - Nếu refresh thành công: tự động gọi lại (replay) toàn bộ các request vừa bị `401` và trả dữ liệu về cho UI.
   - Nếu refresh thất bại (hết hạn cả `refresh_token` 7 ngày): xóa trạng thái phiên và chuyển hướng về `/${locale}/login?callbackUrl=...`.
