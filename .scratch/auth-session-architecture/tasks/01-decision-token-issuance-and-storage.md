# Decision 01: Nguồn Cấp, Nơi Lưu Token & Hợp Đồng Dual-Mode Backend

- **Trạng thái**: ✅ Resolved (Cập nhật 2026-10-31 sang Dual-Mode Backend)
- **Ngày chốt**: 2026-10-31
- **Người chốt**: User

## 1. Bối cảnh
Trendify là social media & marketplace quy mô lớn (~300k–500k users), có tải ảnh/video thường xuyên, đăng nhập đa thiết bị và mở rộng sang mobile app trong tương lai.
Trước đây phương án thuần BFF (`route.ts` đọc cookie gắn `Bearer`) buộc mọi request từ Client Component phải đi qua một tầng Node.js Route Handler tùy chỉnh. Khi Backend do chính team kiểm soát, việc hỗ trợ **Dual-Mode Auth Guard** (đọc token từ cả `Cookie` lẫn header `Authorization: Bearer`) giúp giải phóng hoàn toàn tầng Route Handler trung gian mà vẫn giữ nguyên một hệ thống Auth thống nhất.

## 2. Quyết định
Chọn **Mô hình Dual-Mode Backend + Next.js Server quản lý HttpOnly Cookie**:
1. **Nguồn cấp token từ BE**:
   - `POST /auth/login`, `POST /auth/register` → trả `{ data: { accessToken, refreshToken, expiresIn, user } }` trong body.
   - `POST /auth/refresh` → nhận `{ refreshToken }` trong body, trả `{ data: { accessToken, refreshToken, expiresIn } }`.
2. **Nơi lưu token trên Web**:
   - **Next.js Server** (qua Server Actions `login`/`register`/`logout` và `proxy.ts`) độc quyền ghi/xóa **HttpOnly, Secure, SameSite=Lax, Host-Only Cookie** (`access_token`, `refresh_token`) thông qua `src/networking/refresh.ts` (`getTokens`, `setTokens`, `clearTokens`).
   - JavaScript trên trình duyệt tuyệt đối không đọc/lưu token.
3. **Dual-Mode Auth Guard trên Backend**:
   - Backend chấp nhận access token theo thứ tự ưu tiên:
     1. Header `Authorization: Bearer <accessToken>` (dùng cho Server Component gọi thẳng BE và cho Mobile App).
     2. Cookie `access_token` (dùng cho Client Component trên Web gọi qua Same-Origin Rewrite `/api/v1/*`).
   - Mobile App vẫn dùng trực tiếp hợp đồng body-token + `Authorization: Bearer` và lưu trên Keychain/Keystore.

## 3. Hệ quả
- Không cần viết hay duy trì Route Handler BFF (`src/app/api/v1/[...path]/route.ts`).
- Giữ được Host-Only Cookie (`SameSite=Lax`) trên domain Web, không cần cấu hình CORS phức tạp hay phát sinh request `OPTIONS` preflight.
