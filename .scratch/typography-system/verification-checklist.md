# Verification Checklist: Unified Typography System (`typography-system`)

- **Effort Slug**: `typography-system`
- **Workflow**: [`.agents/workflows/epic-flow.md`](../../.agents/workflows/epic-flow.md)
- **ADR**: [`docs/adr/0006-unified-typography-architecture.md`](../../docs/adr/0006-unified-typography-architecture.md)

---

## ✅ Đã Test Tự Động (Agent Verified)

- [x] `./node_modules/.bin/tsc --noEmit` — **0 errors** (Strict TypeScript, React 19 `ref` + polymorphic `as` + `htmlFor`).
- [x] `./node_modules/.bin/eslint` — **0 errors** (bảo toàn 100% các rule cấm mã màu hex & `window.addEventListener("resize")`, đồng thời kích hoạt thành công rule cấm thẻ `<h1>`–`<h6>` và `<p>` trần trong `src/app/**` và `src/modules/**`).
- [x] `./node_modules/.bin/vitest run` — **36/36 test files — 142/142 tests PASS**:
  - `tests/types/typography-tokens.test.ts` (3/3 pass): Khóa chặt đồng bộ 3 chiều `src/styles/typography.css` $\leftrightarrow$ `src/app/globals.css` (`@theme inline`) $\leftrightarrow$ `src/components/ui/utils.ts` (`extendTailwindMerge`).
  - `tests/components/typography.test.tsx` (16/16 pass): Kiểm chứng đủ 10 `variant`, suy diễn thẻ HTML ngữ nghĩa mặc định (`DEFAULT_ELEMENT_MAP`), đa hình `as` (`h1`, `label` + `htmlFor`), ghi đè `weight` / `color` / `font` không xung đột class, và nhóm bổ trợ `align`, `lineClamp`, `truncate`, `tabular`, `strikethrough`.
  - `tests/integration/vietnamese-typography.test.tsx` (2/2 pass): Kiểm chứng hiển thị dấu tiếng Việt phức tạp, nhấn mạnh `@username` inline và giá tiền VND thẳng cột (`tabular-nums` + `line-through`).
  - `tests/components/ui/toast.test.tsx` (10/10 pass): Xác nhận `<ToastCard />` tích hợp mượt mà với `<Text />`.
- [x] Xóa sạch hoàn toàn `Heading.tsx`, `Price.tsx` và không còn bất kỳ lệnh import `Heading` / `Price` nào trên toàn dự án.
- [x] Ghi chú hoãn có chủ đích: Tạm thời bỏ qua `src/utils/format.ts` (`formatCurrency`) theo yêu cầu của User và để dành `<RichText />` cho giai đoạn triển khai Feed / Marketplace UGC.

---

## 🧪 Cần Test Thủ Công (User Verification)

### 1. Single-Point Tuning (`src/styles/typography.css`)
- [ ] Chạy `yarn dev`, mở trang chủ `http://localhost:3000/vi`.
- [ ] Thử sửa tạm `--typo-body-size` hoặc `--typo-subtext-size` trong `src/styles/typography.css` $\rightarrow$ xác nhận toàn bộ văn bản trên màn hình cập nhật tức thì qua Hot Reload mà không cần đụng vào bất kỳ file `.tsx` nào.

### 2. Responsive Type Scale & Theme
- [ ] Thu phóng trình duyệt qua mốc `768px` (`md`): Tiêu đề lớn (`display`, `h1`, `h2`, `h3`) tự động co giãn mượt từ cỡ Mobile (`28px / 22px / 18px / 16px`) sang cỡ Tablet/Desktop (`36px / 24px / 20px / 17px`).
- [ ] Chuyển đổi **Sáng / Tối / Hệ thống**: Kiểm tra độ tương phản của `color="default"`, `color="muted"`, `color="brand"` trên nền OKLCH Nordic Sage.

### 3. UI & Đa ngôn ngữ
- [ ] Kiểm tra trang `/vi/login`, `/vi/register`, `/vi/following` và `/en` hiển thị đúng font `Plus Jakarta Sans` (tiêu đề), `Be Vietnam Pro` (nội dung tiếng Việt), và `JetBrains Mono` (`tabular-nums` ở thẻ giá sản phẩm).
