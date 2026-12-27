# Implementation Plan: Unified Typography & 2-Tier Text System (`typography-system`)

## 1. File Structure & Responsibilities

| File | Action | Responsibility |
| :--- | :--- | :--- |
| `src/styles/typography.css` | Create | Bảng điều khiển 1 nơi chứa 10 bộ biến CSS `--typo-<variant>-size` & `--typo-<variant>-leading` (kèm `@media (min-width: 768px)` cho `display`, `h1..h3`). |
| `src/app/globals.css` | Modify | Import `../styles/typography.css` và ánh xạ `--text-typo-*` + `--text-typo-*--line-height` vào khối `@theme inline`. |
| `src/components/ui/utils.ts` | Modify | Mở rộng `extendTailwindMerge` nhận diện nhóm `text-typo-*` thuộc `font-size` (tránh bị `tailwind-merge` hiểu nhầm là `text-color` và xóa mất cỡ chữ khi đi kèm `text-muted-foreground`!). |
| `src/styles/fonts.ts` | Modify | Bổ sung weight `"600"` cho `JetBrains_Mono` để số đậm sắc nét thật 100%. |
| `src/utils/format.ts` | Create | Hàm thuần túy `formatCurrency(value, options)` định dạng tiền tệ đa ngôn ngữ. |
| `src/components/common/typography/Heading.tsx` | Delete | Gỡ bỏ component cũ thừa thãi. |
| `src/components/common/typography/Price.tsx` | Delete | Gỡ bỏ component cũ trộn lẫn logic format dữ liệu. |
| `src/components/common/typography/Text.tsx` | Rewrite | Unified Server Component `<Text />` hỗ trợ 10 `variant`, `weight`, `color`, `align`, `font`, `lineClamp`, `truncate`, `tabular`, `strikethrough`, `as` và chuyển tiếp `ref`. |
| `src/components/common/typography/index.ts` | Modify | Chỉ export `* from "./Text"`. |
| `src/app/[locale]/(main)/page.tsx` | Modify | Di cư toàn bộ `Heading`, `Price`, `<p>` trần sang `<Text />` + `formatCurrency`. |
| `src/app/[locale]/(main)/following/page.tsx` | Modify | Di cư sang `<Text />`. |
| `src/app/[locale]/(auth)/login/page.tsx` | Modify | Di cư sang `<Text />`. |
| `src/app/[locale]/(auth)/register/page.tsx` | Modify | Di cư sang `<Text />`. |
| `src/components/common/toast/Toaster.tsx` | Modify | Sử dụng `<Text />` cho nội dung hiển thị của `ToastCard`. |
| `eslint.config.mjs` | Modify | Chặn thẻ trần `<h1>`–`<h6>` và `<p>` ngoài `src/components/common/**`, `src/components/ui/**`, `tests/**`. |
| `.agents/rules/design-system.md` | Modify | Cập nhật quy chuẩn sử dụng `<Text />` & `formatCurrency`. |
| `tests/types/typography-tokens.test.ts` | Create | Contract test khóa chặt `typography.css` ↔ `globals.css` ↔ `utils.ts`. |
| `tests/utils/format.test.ts` | Create | Unit test cho `formatCurrency`. |
| `tests/components/typography.test.tsx` | Rewrite | Unit test toàn diện cho 10 `variant` và toàn bộ props của `<Text />`. |
| `tests/integration/vietnamese-typography.test.tsx` | Modify | Integration test dấu tiếng Việt & bảng giá số thẳng cột với `<Text />` + `formatCurrency`. |

---

## 2. Review Focus (5 Failure Modes Đã Kiểm Soát Trước Khi Code)
1. **Bẫy ngầm `tailwind-merge` xóa mất custom `text-typo-*`**: Mặc định `twMerge("text-typo-body", "text-muted-foreground")` tưởng `text-typo-body` là màu chữ nên xóa mất cỡ chữ! $\rightarrow$ Giải quyết triệt để bằng `extendTailwindMerge` trong `src/components/ui/utils.ts`.
2. **Xung đột thuộc tính `color` của HTML `HTMLElement`**: Dùng `Omit<React.HTMLAttributes<HTMLElement>, "color">` để prop `color?: TTextColor` hoàn toàn sạch kiểu TypeScript.
3. **Synthetic Bold trên `JetBrains_Mono`**: Đã bổ sung `"600"` vào `src/styles/fonts.ts`.
4. **Tương thích React 19 `ref`**: Nhận trực tiếp `ref?: React.Ref<HTMLElement>` chuẩn React 19 không cần bọc `forwardRef` rườm rà, mở đường sẵn cho `<RichText />` đo `scrollHeight` sau này.
5. **False-positive ESLint trên wrapper icon**: Chỉ chặn `h1..h6` và `p`, giữ tự do cho `span` và `div`.

---

## 3. Execution Steps (Task-by-Task)

### Task 01 (Ticket 01): CSS Typography Tokens, `extendTailwindMerge`, Fonts & `formatCurrency`
- [ ] Step 1: Tạo `src/styles/typography.css`
- [ ] Step 2: Cập nhật `src/app/globals.css` & `src/components/ui/utils.ts`
- [ ] Step 3: Cập nhật `src/styles/fonts.ts` & tạo `src/utils/format.ts`

### Task 02 (Ticket 02): Unified `<Text />` Component
- [ ] Step 1: Xóa `Heading.tsx` & `Price.tsx`
- [ ] Step 2: Viết mới `src/components/common/typography/Text.tsx` & cập nhật `index.ts`

### Task 03 (Ticket 03): Migration, ESLint Governance & Full Verification
- [ ] Step 1: Di cư `page.tsx`, `following/page.tsx`, `login/page.tsx`, `register/page.tsx`, `Toaster.tsx`
- [ ] Step 2: Cập nhật `eslint.config.mjs` & `.agents/rules/design-system.md`
- [ ] Step 3: Viết bộ test mới & chạy `tsc --noEmit && eslint && vitest run`
