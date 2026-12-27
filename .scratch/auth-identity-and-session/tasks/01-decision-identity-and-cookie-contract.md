# Decision 01: Định Danh `Anonymous User` Bằng `guest_id` Cookie 0ms & `Standard User` Bằng JWT

- **Trạng thái:** ✅ Resolved (Cập nhật tối ưu chuẩn TikTok / Shopee chống phình DB)
- **Ngày chốt:** 2026-11-22

---

## Quyết định đã chốt

1. **Anonymous User (`me === null` trên FE, có `guest_id` HttpOnly Cookie):**
   - Không tạo dòng trong bảng `users` Postgres và không cấp JWT cho khách chưa đăng ký (giữ DB sạch 100% ở quy mô 500k MAU).
   - Tại `src/proxy.ts`, nếu request chưa có cookie `guest_id` (và không phải prefetch), tự sinh `crypto.randomUUID()` gắn vào cả `request.cookies` lẫn `response.cookies` (`httpOnly`, `maxAge: 365 ngày`) trong 0.01ms.
   - Browser tự gửi `Cookie: guest_id`; `serverAdapter` tự đính kèm header `x-guest-id` sang Backend.
   - Backend dùng `actorId = user?.id ?? guestId` để ghi Audit Log từ giây số 0 và lưu giỏ hàng tạm trên Redis `cart:guest:{guestId}` (tự gộp vào `user.id` khi khách Login/Register).
   - `clearTokens()` khi Logout hoặc hết hạn phiên chỉ xóa `access_token` & `refresh_token`, giữ nguyên `guest_id`.
2. **Standard User (`me !== null` trên FE, có cặp JWT `access_token` & `refresh_token`):**
   - Chỉ cấp khi người dùng Đăng nhập / Đăng ký chính thức.
   - `src/proxy.ts` giữ nguyên quy tắc gọn sạch: có JWT Cookie = `Standard User` (vào được `private`, chặn `guest` trừ khi có `?sessionExpired=true`); không có JWT Cookie = `Anonymous User` (vào được `public` & `guest`, chặn `private`).
