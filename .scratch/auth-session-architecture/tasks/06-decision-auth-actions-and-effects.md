# Decision 06: Login / Register / Logout & Side Effects

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-10-28
- **Người chốt**: User

## 1. Quyết định
- **Server Actions** trong `src/modules/auth/` cho `login`, `register`, `logout`:
  - Gọi BE (chuyển tiếp IP / User-Agent thật).
  - Lưu hoặc xóa cookie qua `credentials.ts`.
  - Effect phía server: `revalidatePath` / `revalidateTag`, log audit.
  - Trả `user` (login / register) về client; không bao giờ trả token.
- **Hook** trong `src/modules/auth/hooks/` (`useLogin`, `useRegister`, `useLogout`):
  - Gọi Server Action.
  - Effect phía client: toast, chuyển trang, cập nhật cache; logout gọi hàm dọn dẹp chung (Decision #05).
- **Không có** Route Handler riêng cho login / register / logout / refresh.

## 2. Lý do
- Server Action gọi trực tiếp từ form, ghi cookie được, không phải dựng thêm endpoint.
- Tách rõ effect server và effect client; thêm effect mới chỉ sửa đúng một chỗ.
