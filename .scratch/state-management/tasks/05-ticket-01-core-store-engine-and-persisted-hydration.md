# Ticket 01: Cài đặt Zustand v5 & Xây dựng Core Store Engine (`src/store/`)

- **Status**: ✅ Completed
- **Blocked by**: None

---

## 1. Mục tiêu (Objective)
Cài đặt `zustand` v5 và xây dựng bộ khung hạ tầng lõi siêu gọn tại `src/store/` gồm sổ đăng ký dọn phiên (`registry.ts`), khuôn tạo store RAM (`createAppStore.ts`), khuôn tạo store lưu trữ trình duyệt chống lỗi Hydration Next.js 16 (`createPersistedStore.ts` + `useStoreHydrated.ts`) kèm kiểm thử đơn vị toàn diện.

---

## 2. Phạm vi thay đổi (Vertical Slice)
1. **Dependencies (`package.json`)**:
   - Cài đặt `zustand` (`^5.0.0`).
2. **Core Store Infrastructure (`src/store/`)**:
   - `src/store/registry.ts`: Quản lý tập hợp các hàm reset phiên (`registerSessionReset`, `resetAllSessionStores`).
   - `src/store/createAppStore.ts`: Bọc `create()` + `devtools` (chỉ bật khi `NODE_ENV === "development"`) + tự đăng ký `store.setState(store.getInitialState(), true)` vào `registry.ts` khi `resetOnLogout !== false`.
   - `src/store/createPersistedStore.ts`: Bọc `create()` + `devtools` + `persist` (`createJSONStorage`, `skipHydration: true`, tiền tố `trendify:<name>`, bắt buộc `version: number`, tự xóa cả RAM lẫn storage khi `resetOnLogout !== false`).
   - `src/store/useStoreHydrated.ts`: Hook React 19 dùng `useSyncExternalStore` + `useEffect` kích hoạt `rehydrate()` an toàn sau khi mount, trả về `false` trên SSR để khớp HTML 100%.
   - `src/store/index.ts`: Export các hàm khuôn mẫu trên và re-export `useShallow` từ `"zustand/react/shallow"`.
3. **Kiểm thử (`tests/store/core-store.test.tsx`)**:
   - Test đầy đủ vòng đời đọc/ghi, `resetAllSessionStores()` với `resetOnLogout: true` vs `false`, `trendify:<name>` storage key, nâng cấp `version`, và SSR `renderToString` của `useStoreHydrated`.

---

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] Mọi file trong `src/store/` tuân thủ giới hạn `≤ 150 dòng/file` của `clean-code.md`, không dùng `any`, không vi phạm rule React 19 `react-hooks/set-state-in-effect`.
- [ ] Sau khi gọi `resetAllSessionStores()`, các store mặc định về đúng `initialState` (vẫn gọi tiếp được các hàm action bình thường), còn store `resetOnLogout: false` giữ nguyên dữ liệu.
- [ ] `tsc --noEmit` và `vitest run tests/store/core-store.test.tsx` pass 100%.
