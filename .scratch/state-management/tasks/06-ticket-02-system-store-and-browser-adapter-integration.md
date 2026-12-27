# Ticket 02: Xây dựng `system.store.ts` & Kết nối Tầng Networking (`browser.ts`)

- **Status**: ✅ Completed
- **Blocked by**: Ticket 01 (`05-ticket-01-core-store-engine-and-persisted-hydration.md`)

---

## 1. Mục tiêu (Objective)
Xây dựng Store toàn cục đầu tiên của vỏ ứng dụng (`src/store/system.store.ts`) và hoàn thiện dứt điểm cả 2 điểm chờ `TODO` bên trong `src/networking/adapters/browser.ts` (`clearClientSessionState` & `openSessionExpiredDialog`).

---

## 2. Phạm vi thay đổi (Vertical Slice)
1. **Global App-Shell Store (`src/store/system.store.ts` & `src/store/index.ts`)**:
   - Tạo `useSystemStore` bằng `createAppStore` quản lý trạng thái hệ thống toàn cục (`isSessionExpiredOpen`, `openSessionExpiredDialog`, `closeSessionExpiredDialog`), đặt `resetOnLogout: false` cho trạng thái cờ dialog (hoặc mở dialog sau khi chạy `clearClientSessionState()` để không tự đóng ngược dialog vừa mở!).
   - Export `useSystemStore` và `type ISystemStore` qua `src/store/index.ts`.
2. **Tích hợp Tầng Mạng (`src/networking/adapters/browser.ts`)**:
   - Trong `clearClientSessionState()`: gọi `getQueryClient().clear()` và `resetAllSessionStores()`, xóa bỏ comment `TODO` cũ.
   - Trong `openSessionExpiredDialog()`: gọi `useSystemStore.getState().openSessionExpiredDialog()`, xóa bỏ comment `TODO` cũ.
3. **Kiểm thử tích hợp xuyên tầng (`tests/store/system-store.test.ts` & `tests/networking/adapters/browser.test.ts`)**:
   - Kiểm tra trực tiếp luồng `handleSessionExpired("dialog")` và `browserAdapter.onUnauthorized`: xác nhận mọi store phiên cũ bị xóa sạch, `QueryClient` được clear, và `useSystemStore.getState().isSessionExpiredOpen` chuyển thành `true` chính xác!

---

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] Không còn bất kỳ `TODO` nào tồn đọng trong `src/networking/adapters/browser.ts`.
- [ ] Lưu ý thứ tự quan trọng: trong `handleSessionExpired("dialog")`, `clearClientSessionState()` chạy trước rồi mới gọi `openSessionExpiredDialog()` — đảm bảo cờ `isSessionExpiredOpen` bật thành `true` và không bị chính lệnh reset tắt mất.
- [ ] Pass 100% `tsc --noEmit` và bộ test `tests/store/system-store.test.ts` + `tests/networking/adapters/browser.test.ts`.
