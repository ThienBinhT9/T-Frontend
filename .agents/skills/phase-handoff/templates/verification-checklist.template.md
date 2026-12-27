# Verification Checklist — <Tên Tính Năng / Effort Slug>

- **Effort Slug:** `<effort-slug>`
- **Ngày hoàn thành:** `YYYY-MM-DD`
- **Luồng thực thi:** `<flow-epic | flow-feature-large | flow-feature-medium | flow-feature-small | flow-bug>`
- **Phạm vi Tickets đã đóng:** `<Ticket 01 .. Ticket NN>`

---

## 1. Đã Kiểm Chứng Tự Động (Automated Verification — 100% Green)

### 1.1. Cổng Kỹ Thuật CLI (Static & Unit/Integration Gates)
- [x] **TypeScript Strict Check (`npx tsc --noEmit`)**: `0 errors`
- [x] **ESLint AST & Architectural Boundaries (`npm run lint`)**: `0 errors, 0 warnings` (đã kiểm soát ranh giới `@/modules/*`, cấm raw `fetch`, cấm trực tiếp `localStorage`, bắt buộc `<Text />` & `<AppLink>`)
- [x] **Vitest Suite (`npx vitest run`)**: `<X>/<X> test files passed (<Y> tests)` — bao gồm toàn bộ Acceptance & Regression Tests mới trong `tests/`
- [x] **Debug Tag Hygiene (`.agents/hooks/stop-guard.mjs`)**: `0` tag `[DEBUG-xxxx]` còn sót trong codebase

### 1.2. Kết Quả Kiểm Định Kép (`phase-review`)
- [x] **Static 4-Axis Audit (`code-auditor`)**: `PASS` trên cả 4 trục (*Spec & ADR, Modular & Clean Code, Security & HTTP-Only Cookie, React 19 Perf & OKLCH Design System*)
- [x] **Live Browser QA (`browser-verifier` qua Chrome DevTools MCP)**:
  - **Routes & Viewports đã xác minh**: `<danh sách URL /vi/..., /en/... trên Desktop 1440px & Mobile 375px, Light & Dark mode>`
  - **`chrome-devtools`**: `0` lỗi Console, `0` lỗi React Hydration Mismatch, luồng tương tác chính hoạt động chuẩn
  - **`cookie-debugging`**: `<PASS / N/A — ghi rõ kết quả kiểm tra HttpOnly cookie & proxy redirect>`
  - **`a11y-debugging`**: `<PASS / N/A — ghi rõ kết quả kiểm tra heading, focus trap, độ tương phản OKLCH>`
  - **`debug-optimize-lcp`**: `<PASS / N/A — ghi rõ chỉ số LCP, CLS & chống FOUC>`
  - **`memory-leak-debugging`**: `<PASS / N/A — ghi rõ kết quả đối chiếu Heap Snapshot khi chuyển route/unmount>`

---

## 2. Kết Tinh Tri Thức Hệ Thống (Knowledge Crystallization)

- **Đồng bộ `docs/CONTEXT.md`**: `<Đã cập nhật thuật ngữ/luật nghiệp vụ ... | Không phát sinh thuật ngữ mới>`
- **Trạng thái `docs/adr/`**: `<Đã chuyển ADR-NNNN sang Accepted | Không phát sinh quyết định kiến trúc mới>`
- **Tài liệu chuyên sâu `docs/learn/`**: `<Đã tạo/cập nhật docs/learn/NN-...-deep-dive.md | Không cần vì tính năng sử dụng hạ tầng sẵn có>`

---

## 3. Cần Kiểm Tra Thủ Công Bởi Con Người (Concise Human Verification)

> Chỉ liệt kê những hạng mục **máy/MCP không thể tự xác nhận 100%** (ví dụ: cổng OAuth/3DS thật của đối tác ngoài, cảm nhận vi chuyển động vật lý trên thiết bị di động thật, hoặc thẩm định độ tinh tế UX/copywriting).

1. **`<Kịch bản thủ công 1 — ngắn gọn, tối đa 2-3 bước>`**
   - *Thao tác*: `<Bước thực hiện cụ thể trên trình duyệt / thiết bị thật>`
   - *Kỳ vọng*: `<Kết quả mong đợi rõ ràng>`
2. **`<Kịch bản thủ công 2 (nếu có)>`**
   - *Thao tác*: `<Bước thực hiện>`
   - *Kỳ vọng*: `<Kết quả mong đợi>`
