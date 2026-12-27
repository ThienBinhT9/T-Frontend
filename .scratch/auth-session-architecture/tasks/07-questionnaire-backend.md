# Questionnaire & Hợp Đồng BE — Auth Session (Decision #07)

- **Trạng thái**: ✅ Resolved (Cập nhật 2026-10-31 sang Dual-Mode Auth Guard)
- **Bối cảnh**: Web Trendify (Next.js 16) và Mobile App dùng chung một Backend. Backend hỗ trợ **Dual-Mode Auth Guard** (đọc access token từ cả `Authorization: Bearer` lẫn `Cookie: access_token`).

## 1. Hợp đồng API Auth trên Backend
| API | Request | Response |
|---|---|---|
| `POST /auth/login` | `{ email, password }` | `{ data: { accessToken, refreshToken, expiresIn, user } }` |
| `POST /auth/register` | `{ ... }` | `{ data: { accessToken, refreshToken, expiresIn, user } }` |
| `POST /auth/refresh` | `{ refreshToken }` | `{ data: { accessToken, refreshToken, expiresIn } }` |
| `POST /auth/logout` | `{ refreshToken }` + Auth | `204` hoặc `{ data: null }` |
| Các API nghiệp vụ khác | Chấp nhận **1 trong 2**:<br>1. Header `Authorization: Bearer <accessToken>` (RSC & Mobile)<br>2. Cookie `access_token=<accessToken>` (Web Client qua `/api/v1/*` rewrites) | `{ data, meta? }` |

## 2. Các thông số & Cơ chế Bảo mật đã chốt với BE
1. **Thời hạn token**: Access token **3 giờ** (`10800`s); Refresh token **30 ngày**, xoay vòng mỗi lần refresh.
2. **Ân hạn khi xoay vòng Refresh Token (Grace Period 30 giây)**:
   - Sau khi refresh token `R1` đã đổi lấy `R2`, BE chấp nhận `R1` thêm **30 giây** (lưu `replaced_by` + `rotated_at`) và trả lại đúng cặp token mới đã cấp.
   - Dùng lại token cũ ngoài cửa sổ 30 giây → phát hiện token theft → **hủy toàn bộ session**.
3. **Thu hồi tức thì (Instant Revocation)**:
   - Access token là JWT chứa `sid` (Session ID).
   - Khi logout, đăng xuất thiết bị khác, hoặc đổi mật khẩu: BE ghi `sid` vào danh sách thu hồi trên Redis (TTL = 3 giờ).
   - Mỗi request: BE verify JWT rồi kiểm tra `sid` trong Redis ($O(1)$). Nếu đã thu hồi → trả `401 SESSION_REVOKED`.
4. **Mã lỗi chuẩn cho HTTP 401**:
   - `TOKEN_EXPIRED`: Access token hết hạn.
   - `TOKEN_INVALID`: Access token sai / giả mạo.
   - `SESSION_REVOKED`: Session đã bị thu hồi trên Redis.
   - `REFRESH_TOKEN_INVALID`: Refresh token sai / hết hạn / đã dùng lại ngoài ân hạn.
5. **Upload file lớn (Ảnh 10MB / Video 100MB)**:
   - Dùng **Presigned URL** để trình duyệt `PUT` trực tiếp lên Storage/CDN (S3/R2).
6. **Hạ tầng & Region**:
   - Đặt cả Next.js và Backend tại **Singapore** (`ap-southeast-1` / `sin1`).
