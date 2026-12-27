# Decision 04: Cơ chế Dọn Sạch Phiên (`clearClientSessionState`), DevTools & Rào Chắn Hiệu Năng ESLint

- **Status**: ✅ Resolved
- **Effort**: `state-management`
- **Date**: 2026-11-15
- **Chosen Option**: **Option A — Self-Registering Session Reset (`resetOnLogout: true` mặc định) + 3 Tầng Khóa ESLint + Xây Core `src/store/` & `dialog.store.ts` (YAGNI cho Module Stores)**

---

## 1. Bối cảnh & Vấn đề cần chốt
Hoàn thiện cơ chế vận hành an toàn tự động cho kiến trúc Zustand v5:
1. Chống rò rỉ dữ liệu người dùng cũ trên máy tính dùng chung khi Logout hoặc hết phiên (`401`) tại `src/networking/adapters/browser.ts` mà không làm phình bundle hay phụ thuộc vào trí nhớ của lập trình viên.
2. Chặn lỗi tụt FPS do gọi `use*Store()` không truyền selector trong React Component.
3. Chốt phạm vi store khởi tạo thực tế ngay trong Epic nền tảng này.

---

## 2. Các Phương Án Đã Xét
- **Option A (`Chosen`)**:
  1. **Self-Registering Session Reset (`resetAllSessionStores`)**: Mặc định `resetOnLogout = true` trong `createAppStore` / `createPersistedStore`; tự động đăng ký callback khôi phục `initialState` + xóa storage vào `src/store/registry.ts`. Nối trực tiếp vào `clearClientSessionState()` trong `src/networking/adapters/browser.ts` (cùng hàm `logout` nếu có ở client).
  2. **DevTools tự động**: Chỉ kích hoạt `devtools` khi `process.env.NODE_ENV === "development"`.
  3. **3 Tầng Khóa ESLint (`eslint.config.mjs`)**:
     - Cấm `import ... from "zustand"` trực tiếp ngoài `src/store/**`.
     - Cấm gọi `use*Store()` với `0` đối số (bắt buộc Atomic Selector hoặc `useShallow`).
     - Cấm import thọc sâu chéo module vào `@*/stores/*`.
  4. **Phạm vi Store (YAGNI)**: Triển khai trọn vẹn `src/store/` + `src/store/dialog.store.ts` (`useDialogStore`) nối vào `openSessionExpiredDialog()` của `browser.ts`; không tạo trước store giả cho `@feed` hay `@marketplace` khi chưa làm UI.
- **Option B: Reset thủ công trong `browser.ts` & Không khóa ESLint** — Bị loại do rủi ro cao bỏ sót dữ liệu phiên cũ và suy giảm hiệu năng.
- **Option C: Tạo trước store dự đoán cho `@feed` và `@marketplace`** — Bị loại do vi phạm YAGNI.

---

## 3. Quyết định Chốt
Chọn **Option A**: Khép kín trọn vẹn kiến trúc bảo mật phiên, hiệu năng selector và quản trị ESLint tự động.
