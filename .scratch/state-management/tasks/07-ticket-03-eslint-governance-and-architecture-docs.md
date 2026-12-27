# Ticket 03: Kích hoạt 3 Hàng Rào ESLint Governance & Tài Liệu Quy Chuẩn

- **Status**: ✅ Completed
- **Blocked by**: Ticket 01 (`05-ticket-01-core-store-engine-and-persisted-hydration.md`), Ticket 02 (`06-ticket-02-system-store-and-browser-adapter-integration.md`)

---

## 1. Mục tiêu (Objective)
Thiết lập 3 hàng rào bảo vệ tự động trong `eslint.config.mjs` nhằm ngăn ngừa sử dụng sai kiến trúc Zustand, viết tài liệu hướng dẫn ngắn gọn cho team/AI Agent tại `.agents/rules/state-management.md`, và chạy kiểm thử hồi quy toàn dự án.

---

## 2. Phạm vi thay đổi (Vertical Slice)
1. **ESLint Governance (`eslint.config.mjs`)**:
   - **Rule 1 (Khóa import `zustand` trần)**: Chặn `zustand`, `zustand/middleware`, `zustand/react/shallow`, `zustand/vanilla` bên ngoài `src/store/**` (thêm `src/store/**` vào danh sách ngoại lệ được phép import `zustand`).
   - **Rule 2 (Khóa gọi Store thiếu Selector)**: Thêm AST selector `CallExpression[callee.name=/^use[A-Z].*Store$/][arguments.length=0]` vào `baseRestrictedSyntaxRules` để báo lỗi ngay khi gọi `use*Store()` không đối số.
   - **Rule 3 (Khóa import thọc sâu chéo Module)**: Chặn truy cập trực tiếp vào `@<module>/stores/*` hoặc `@/modules/<module>/stores/*` từ bên ngoài module đó (cho phép các file bên trong chính `src/modules/<module>/**` dùng bình thường `@<module>/stores/*`, còn từ `src/app/**` hoặc module khác bắt buộc đi qua cổng công khai `@<module>` tại `index.ts`).
2. **Tài liệu Quy chuẩn (`.agents/rules/state-management.md`)**:
   - Đúc kết ngắn gọn Phễu lọc 4 cổng, quy tắc "1 Module = Mặc định 1 `<module>.store.ts`", và ví dụ chuẩn `createAppStore` / `createPersistedStore` / `useShallow`.
3. **Kiểm thử Hợp đồng Quản trị (`tests/types/store-governance.test.ts`)**:
   - Xác minh các quy tắc ESLint Zustand luôn hiện diện trong `eslint.config.mjs` và kiểm thử toàn bộ test suite dự án.

---

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] Kiểm tra giả lập ESLint xác nhận bắt đúng cả 3 lỗi: import `zustand` ngoài `src/store/`, gọi `useSystemStore()` thiếu selector, và import `@feed/stores/feed.store` từ module khác.
- [ ] Pass 100% `./node_modules/.bin/tsc --noEmit`, `./node_modules/.bin/eslint` (0 errors), và toàn bộ `./node_modules/.bin/vitest run`.
