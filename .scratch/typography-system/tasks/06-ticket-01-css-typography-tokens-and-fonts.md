# Ticket 01: CSS Typography Tokens (`typography.css`), Fonts Update & `formatCurrency`

- **Status**: Pending Approval
- **Blocked by**: None

---

## 1. Mục tiêu (Objective)
Thiết lập "bảng điều khiển 1 nơi" tại `src/styles/typography.css` nối vào `@theme inline` của Tailwind CSS v4, bổ sung weight `"600"` cho `JetBrains_Mono`, và tạo hàm tiện ích thuần túy `formatCurrency` tại `src/utils/format.ts`.

---

## 2. Phạm vi thay đổi (Vertical Slice)
1. **Tạo mới `src/styles/typography.css`**:
   - Khai báo đầy đủ 10 bộ biến `--typo-<variant>-size` và `--typo-<variant>-leading` tại `:root` và `@media (min-width: 768px)` cho các tiêu đề responsive (`display`, `h1`, `h2`, `h3`).
2. **Cập nhật `src/app/globals.css`**:
   - `@import "../styles/typography.css";`
   - Đăng ký `--text-typo-<variant>` và `--text-typo-<variant>--line-height` vào khối `@theme inline`.
3. **Cập nhật `src/styles/fonts.ts`**:
   - Bổ sung weight `"600"` vào `JetBrains_Mono` (`weight: ["400", "500", "600"]`).
4. **Tạo mới `src/utils/format.ts`**:
   - Cài đặt `formatCurrency(value: number, options?: IFormatCurrencyOptions): string`.
5. **Tạo mới Unit & Contract Tests**:
   - `tests/types/typography-tokens.test.ts`
   - `tests/utils/format.test.ts`

---

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] Đủ 10 cấp chữ trong `typography.css` khớp 1:1 với `@theme inline` trong `globals.css`.
- [ ] `formatCurrency` định dạng chính xác tiền tệ `VND` và ngoại tệ theo `locale`.
- [ ] Pass `tsc --noEmit`, `eslint`, và unit tests mới.
