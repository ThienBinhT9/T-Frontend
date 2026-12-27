# Ticket 03: Di cư Codebase, ESLint Governance & Kiểm thử Toàn diện

- **Status**: Pending Approval
- **Blocked by**: Ticket 01, Ticket 02

---

## 1. Mục tiêu (Objective)
Di cư toàn bộ các trang/component hiện có sang `<Text />` + `formatCurrency`, kích hoạt hàng rào ESLint khóa thẻ `<h1>`–`<h6>` và `<p>` trần ở tầng màn hình/nghiệp vụ, cập nhật tài liệu quy chuẩn và hoàn thiện toàn bộ test suite.

---

## 2. Phạm vi thay đổi (Vertical Slice)
1. **Di cư các trang & component hiện có**:
   - `src/app/[locale]/(main)/page.tsx`
   - `src/app/[locale]/(main)/following/page.tsx`
   - `src/app/[locale]/(auth)/login/page.tsx`
   - `src/app/[locale]/(auth)/register/page.tsx`
   - `src/components/common/toast/Toaster.tsx` (dùng `<Text />` cho nội dung Toast đồng bộ cỡ chữ `subtext` / `caption`).
2. **Bật ESLint Governance trong `eslint.config.mjs`**:
   - Chặn `JSXOpeningElement[name.name=/^(h[1-6]|p)$/]` trên toàn dự án, mở khóa ngoại lệ cho `src/components/common/**`, `src/components/ui/**`, và `tests/**`.
   - Cập nhật thông báo lỗi của rule `next/font/google` chỉ nhắc dùng `<Text />`.
3. **Cập nhật `.agents/rules/design-system.md`**:
   - Cập nhật mục `2. Typography Primitives` theo kiến trúc Unified `<Text />` mới.
4. **Cập nhật Unit & Integration Tests**:
   - `tests/components/typography.test.tsx`
   - `tests/integration/vietnamese-typography.test.tsx`

---

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] Không còn bất kỳ lệnh import `Heading` hay `Price` nào trên toàn dự án.
- [ ] ESLint bắt lỗi chính xác khi viết thẻ `<h1>`–`<h6>` hoặc `<p>` trần trong `src/app/**` và `src/modules/**`.
- [ ] Pass 100% `tsc --noEmit`, `eslint`, và toàn bộ `vitest run`.
