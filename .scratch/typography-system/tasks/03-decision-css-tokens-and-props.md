# Decision 03: Bảng Điều Khiển CSS Typography Tokens & Bộ Props Đa Chiều

- **Trạng thái**: ✅ Resolved
- **Lựa chọn**: **Option A** — Quản lý tập trung kích thước & chiều cao dòng tại `src/styles/typography.css` nối vào `@theme inline` của `src/app/globals.css`, kết hợp bộ Props trực giao trên `<Text />`.

## Lý do cốt lõi
1. **"Vặn 1 nút đổi toàn dự án"**: Mọi thay đổi cỡ chữ chính (`--typo-body-size`), chữ phụ (`--typo-subtext-size`) hay tiêu đề (`--typo-h1-size`...) chỉ cần sửa duy nhất tại `src/styles/typography.css` (bao gồm cả quy tắc co giãn tự động Mobile $\rightarrow$ Desktop cho `display`, `h1..h3`).
2. **Bộ Props sạch bóng class thủ công**: Cung cấp đầy đủ `variant`, `weight`, `color`, `align`, `lineClamp`, `truncate`, `tabular`, `strikethrough`, `font`, `as` kèm gợi ý TypeScript Autocomplete.
3. **Bổ sung weight `"600"` cho `JetBrains_Mono`** tại `src/styles/fonts.ts` để hiển thị số/giá tiền in đậm sắc nét thật 100% (tránh trình duyệt tự tô đậm giả).
