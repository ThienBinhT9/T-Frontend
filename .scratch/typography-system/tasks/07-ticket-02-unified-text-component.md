# Ticket 02: Xây dựng Unified `<Text />` Component & Gỡ bỏ `Heading.tsx` / `Price.tsx`

- **Status**: Pending Approval
- **Blocked by**: Ticket 01 (`06-ticket-01-css-typography-tokens-and-fonts.md`)

---

## 1. Mục tiêu (Objective)
Thay thế bộ 3 component rời rạc cũ bằng duy nhất 1 Server Component `<Text />` đa năng tại `src/components/common/typography/Text.tsx` kết nối trực tiếp vào bộ CSS Typography Tokens của Ticket 01.

---

## 2. Phạm vi thay đổi (Vertical Slice)
1. **Xóa file cũ**:
   - Xóa `src/components/common/typography/Heading.tsx`.
   - Xóa `src/components/common/typography/Price.tsx`.
2. **Viết lại `src/components/common/typography/Text.tsx`**:
   - Không đặt `"use client"` (giữ nguyên Server Component 0KB JS).
   - Hỗ trợ nhận `ref` chuẩn React 19 để mở đường cho `<RichText />` sau này.
   - Cài đặt ánh xạ thẻ mặc định `DEFAULT_ELEMENT_MAP` (`display/h1 -> h1`, `h2 -> h2`, `h3 -> h3`, `subheading -> h4`, `body-lg/body/subtext -> p`, `caption/overline -> span`).
   - Hỗ trợ trọn bộ props: `variant`, `weight`, `color`, `align`, `font`, `lineClamp`, `truncate`, `tabular`, `strikethrough`, `as`, `className`.
3. **Cập nhật `src/components/common/typography/index.ts`**:
   - Chỉ export `* from "./Text"`.

---

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] `<Text />` tự động render đúng thẻ HTML ngữ nghĩa khi không truyền `as` và cho phép ghi đè bằng `as`.
- [ ] Truyền `weight`, `color`, hoặc `font` ghi đè sạch sẽ mặc định của `variant` không bị trùng class CSS.
- [ ] Không còn file `Heading.tsx` và `Price.tsx` trong thư mục `typography/`.
