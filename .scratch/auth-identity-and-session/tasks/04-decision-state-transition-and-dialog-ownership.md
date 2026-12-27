# Decision 04: Quản Lý `useSystemStore` Tối Giản & Ma Trận Chuyển Đổi State Trong Dialog

- **Trạng thái:** ✅ Resolved — **Option A (`isAuthDialogOpen: boolean` + Gom trọn logic vào trong Dialog)**
- **Ngày chốt:** 2026-11-22

---

## Quyết định đã chốt

1. **`src/store/system.ts` chỉ lưu duy nhất 1 biến boolean `isAuthDialogOpen`**:
   - Actions: `openAuthDialog()`, `closeAuthDialog()` (idempotent).
   - Không lưu trùng `mode` / `reason` (Zero Derived State), giữ vai trò "công tắc bật/tắt" thuần túy.
2. **Xử lý khi chính token 30 ngày của `anonymous` bị hết hạn (`401`) tại `browserAdapter`**:
   - Vì `anonymous` user không có mật khẩu để "đăng nhập lại vào `anon_id` cũ", nếu `getUserType(me) === "anonymous"` mà gặp `401` thì dọn sạch phiên anonymous chết đó về `null` (kèm xóa cookie chết).
3. **Toàn bộ logic phân nhánh đặt gọn bên trong Dialog (dựa trên `getUserType(me)`)**:
   - **Khi `getUserType(me) === "standard"`** $\rightarrow$ chắc chắn 100% là ca **Hết hạn phiên (`401`)**:
     - Tiêu đề: *"Phiên đăng nhập đã hết hạn"*.
     - Đăng nhập lại cùng `Standard User A` (`prev.id === next.id`): giữ nguyên Zustand nháp/scroll, cập nhật `me`, `invalidateQueries()`, `router.refresh()`.
     - Đăng nhập sang `Standard User B` khác (`prev.id !== next.id`): chạy `clearClientSessionState()` xóa sạch 100% cache & nháp của `A` trước, sau đó set `me = B` + `router.refresh()`.
     - Bấm Đóng (X): chạy `clearClientSessionState()`, set `me = null`, gọi Server Action xóa Ghost Cookie + `router.refresh()`.
   - **Khi `getUserType(me) !== "standard"` (`"anonymous"` hoặc `"unauthenticated"`)** $\rightarrow$ chắc chắn 100% là ca **Đăng nhập / Nâng cấp lên `standard`**:
     - Tiêu đề: *"Đăng nhập để tiếp tục"*.
     - Đăng nhập thành công lên `Standard User`: giữ nguyên Zustand nháp/scroll đang thao tác, cập nhật `me = newUser`, `invalidateQueries()` (lấy giỏ hàng/dữ liệu BE vừa merge từ `anonUserId` sang `standardUserId`) + `router.refresh()`.
     - Bấm Đóng (X): **chỉ tắt Dialog (`closeAuthDialog()`)**, tuyệt đối không xóa state và không xóa Cookie để bảo toàn nguyên vẹn phiên `anonymous` đang sống!
