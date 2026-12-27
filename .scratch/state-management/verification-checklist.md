# Verification Checklist: Client State Management Architecture (`state-management`)

- **Effort Slug**: `state-management`
- **Workflow**: [`.agents/workflows/epic-flow.md`](../../.agents/workflows/epic-flow.md)
- **Spec**: [`spec.md`](./spec.md)
- **ADR**: [`docs/adr/0007-client-state-management-architecture.md`](../../docs/adr/0007-client-state-management-architecture.md)

---

## ✅ Đã Test Tự Động (Agent Verified)

- [x] `./node_modules/.bin/tsc --noEmit` — **0 errors** (Strict TypeScript với Zustand v5.1.0, React 19 `useSyncExternalStore`).
- [x] `./node_modules/.bin/eslint` — **0 errors** trên toàn dự án.
- [x] **ESLint Governance Smoke Tests (`--stdin`)**:
  - Bắt chính xác lỗi `import { create } from "zustand"` ngoài `src/store/**`.
  - Bắt chính xác lỗi gọi `use*Store()` thiếu selector (`arguments.length === 0`).
  - Bắt chính xác lỗi import thọc sâu `@marketplace/stores/*` từ trong `src/modules/feed/**`, trong khi vẫn **cho phép** import nội bộ `@feed/stores/*` bên trong chính `src/modules/feed/**`.
- [x] `./node_modules/.bin/vitest run` — **39/39 test files — 160/160 tests PASS**:
  - `tests/store/core-store.test.tsx` (11/11 pass): `registerSessionReset` (Map theo `name` chống tích tụ closure khi HMR), `resetAllSessionStores`, `createAppStore` (`resetOnLogout: true` vs `false`, giữ nguyên hàm action sau reset), `createPersistedStore` (`localStorage` + `sessionStorage`, `partialize`, `version`/`migrate`, tự dọn JSON hỏng trong `getItem` chống treo Skeleton, chặn race condition Logout vs Async Hydration nhờ cơ chế gốc Zustand 5.1, chống crash SSR & `QuotaExceededError`), `useStoreHydrated` trả về `false` trên SSR `renderToString`, và re-export `useShallow`.
  - `tests/store/system.test.ts` (3/3 pass): Khởi tạo, mở/đóng `isSessionExpiredOpen`, tự động reset khi `resetAllSessionStores()`.
  - `tests/networking/adapters/browser.test.ts` (6/6 pass): Khi gặp `401` (`expiredAction: "dialog"`), đồng thời xóa cache `QueryClient`, gọi `resetAllSessionStores()` và bật `useSystemStore.getState().isSessionExpiredOpen === true`; còn chế độ `redirect` giữ cờ dialog `false`.
  - `tests/types/store-governance.test.ts` (2/2 pass): Khóa hợp đồng cấu hình 3 rule ESLint trong `eslint.config.mjs` và tài liệu `.agents/rules/state-management.md`.
- [x] Tuân thủ `clean-code.md`: Toàn bộ thư mục `src/store/` chỉ còn **4 file (183 dòng tổng cộng, file lớn nhất 127 dòng)**, không `any`, có comment giải thích rõ cho các khối `catch` fallback an toàn, và `browser.ts` import trực tiếp `@/store/createStore` & `@/store/system` không kéo `"use client"` vào `@/networking`.

---

## 🧪 Cần Test Thủ Công (User Verification)

### 1. Redux DevTools Extension (Môi trường Development)
- [ ] Chạy `yarn dev`, mở ứng dụng trên Chrome cùng tiện ích **Redux DevTools**.
- [ ] Khi có thao tác gọi action của store (ví dụ `useSystemStore.getState().openSessionExpiredDialog()`), xác nhận store `Trendify/system` và tên action `system/openSessionExpiredDialog` hiển thị tường minh trong DevTools.

### 2. Trải Nghiệm Editor (VS Code ESLint Guardrails)
- [ ] Thử gõ nháp `import { create } from "zustand"` hoặc `useSystemStore()` (thiếu selector) trong một file thử nghiệm ở `src/app/` hoặc `src/modules/` $\rightarrow$ xác nhận VS Code báo gạch đỏ ngay lập tức với thông báo hướng dẫn tiếng Việt rõ ràng (nhớ xóa đoạn nháp sau khi thử).

### 3. Production Build Sanity (Tùy chọn)
- [ ] Chạy `yarn build` để xác nhận Next.js 16 biên dịch trọn vẹn cả Server Components và Client Components không có cảnh báo Hydration hay RSC boundary.
