# ADR 0006: Kiến Trúc Unified Typography & 2-Tier Text Token System

- **Trạng thái**: Accepted
- **Ngày**: 2026-11-14
- **Liên quan**: [ADR 0001](./0001-i18n-architecture.md)

---

## 1. Bối cảnh (Context)

Dự án **Trendify** kết hợp **Mạng xã hội nhiều văn bản (Social Feed kiểu Threads)** và **Sàn thương mại điện tử mật độ cao (Marketplace kiểu Shopee/Instagram Shop)** hỗ trợ song ngữ Việt – Anh (`Be Vietnam Pro`, `Plus Jakarta Sans`, `JetBrains Mono`).

Các component chữ ban đầu (`Heading.tsx`, `Text.tsx`, `Price.tsx`) gặp 3 hạn chế kiến trúc:
1. Tồn tại nhiều component chồng chéo khiến lập trình viên phải liên tục ghi đè `className` thủ công; `Price.tsx` trộn lẫn logic format tiền tệ cứng (`vi-VN`) vào tầng UI.
2. Cỡ chữ viết cứng rải rác bằng class Tailwind trong từng component thay vì quản lý từ một bảng CSS Token trung tâm.
3. Chưa có quy tắc ESLint ngăn chặn việc viết thẻ `<h1>`–`<h6>` và `<p>` trần ở các trang nghiệp vụ.

---

## 2. Các Quyết Định Kiến Trúc (Decisions)

### 2.1. Quy hoạch về duy nhất 1 Component `<Text />`
- Xóa bỏ `Heading.tsx` và `Price.tsx`, đưa 100% văn bản về `<Text />` (`src/components/common/typography/Text.tsx`).
- Tự động suy diễn thẻ HTML chuẩn SEO theo `variant` (`h1..h3`, `h4`, `p`, `span`) nhưng cho phép ghi đè linh hoạt qua prop `as`.
- Tách hàm định dạng số tiền sang tiện ích thuần túy `formatCurrency` tại `src/utils/format.ts`, kết hợp với `<Text tabular font="mono">` khi hiển thị giá hoặc con số biến thiên.

### 2.2. Thang đo 10 `variant` chuẩn Social + Marketplace hiện đại
- `display` (`28px` $\rightarrow$ `36px`, Bold `700`, `font-heading`)
- `h1` (`22px` $\rightarrow$ `24px`, Bold `700`, `font-heading`)
- `h2` (`18px` $\rightarrow$ `20px`, Semibold `600`, `font-heading`)
- `h3` (`16px` $\rightarrow$ `17px`, Semibold `600`, `font-heading`)
- `subheading` (`15px`, Semibold `600`, `font-sans`)
- `body-lg` (`17px`, Regular `400`, `font-sans`)
- `body` (`15px`, Regular `400`, `font-sans` — chữ chính mặc định toàn App)
- `subtext` (`14px`, Regular `400`, `font-sans` — chữ phụ toàn App)
- `caption` (`12px`, Regular `400`, `font-sans`)
- `overline` (`11px`, Semibold `600`, `uppercase`, `font-sans`)

### 2.3. Bảng điều khiển 1 nơi (`src/styles/typography.css` + `@theme inline`)
- Khai báo tập trung các biến `--typo-*-size` và `--typo-*-leading` tại `src/styles/typography.css` và ánh xạ vào `@theme inline` trong `src/app/globals.css`.
- Bổ sung weight `"600"` cho `JetBrains_Mono` tại `src/styles/fonts.ts`.
- `<Text />` hỗ trợ đầy đủ bộ props trực giao: `variant`, `weight`, `color`, `align`, `lineClamp`, `truncate`, `tabular`, `strikethrough`, `font`, `as`.

### 2.4. Kỷ luật ESLint Governance
- Cấu hình `no-restricted-syntax` trong `eslint.config.mjs` chặn việc dùng thẻ `<h1>`–`<h6>` và `<p>` trần trong `src/app/**` và `src/modules/**` (chỉ mở ngoại lệ cho `src/components/common/**` và `src/components/ui/**`).

---

## 3. Hệ quả (Consequences)
- **Tích cực**: Chỉnh sửa kích thước bất kỳ cấp chữ nào tại 1 file duy nhất (`src/styles/typography.css`) sẽ lập tức có hiệu lực đồng bộ trên toàn bộ dự án; đảm bảo độ sắc nét cho dấu tiếng Việt và ngăn ngừa phân mảnh giao diện khi mở rộng quy mô lớn.
- **Ràng buộc**: Mọi tiêu đề và đoạn văn ở các trang/module bắt buộc sử dụng `<Text />` từ `@/components/common`.
