# Đặc Tả Kỹ Thuật (Specification): Hệ Thống Unified Typography & 2-Tier Text Tokens (`typography-system`)

- **Effort Slug**: `typography-system`
- **Workflow**: [`.agents/workflows/epic-flow.md`](../../.agents/workflows/epic-flow.md)
- **Decisions Reference**: [Wayfinder Map](./tasks/00-map.md) & [ADR 0006](../../docs/adr/0006-unified-typography-architecture.md)

---

## 1. Problem Statement (Vấn đề từ góc nhìn User & Developer)
Trong nền tảng lai **Social Media + Marketplace** như **Trendify**, văn bản chiếm hơn 80% diện tích giao diện (từ tiêu đề trang cá nhân, nội dung bài viết tiếng Việt dài, bình luận, tên sản phẩm trên lưới hàng hóa, giá tiền biến động theo thời gian thực, đến các nhãn trạng thái nhỏ).

Hệ thống chữ hiện tại đang tồn tại 4 vấn đề lớn:
1. **Phân mảnh Component**: Tồn tại đồng thời `<Heading />`, `<Text />`, `<Price />` khiến lập trình viên bối rối khi lựa chọn, thậm chí phải liên tục ghi đè `className="text-2xl font-bold"` thủ công vì thang cỡ chữ mặc định của `<Heading />` (`text-5xl = 48px`) không phù hợp với giao diện ứng dụng hiện đại.
2. **Không thể điều chỉnh tập trung ở 1 nơi**: Cỡ chữ đang viết cứng bằng các class Tailwind rời rạc bên trong từng file `.tsx` và thẻ `<p>` trần ở các trang. Khi muốn tinh chỉnh cỡ chữ chính (`body`) hay chữ phụ (`subtext`) cho toàn dự án sẽ phải lục sửa hàng chục file.
3. **Trộn lẫn định dạng dữ liệu với UI**: `<Price />` gán cứng `locale = "vi-VN"` và `currency = "VND"` ngay trong component giao diện, đồng thời `JetBrains_Mono` mới chỉ nạp weight `400, 500` nên khi hiển thị giá in đậm `600` trình duyệt phải tự tô đậm giả (synthetic bold).
4. **Thiếu hàng rào bảo vệ tự động**: Chưa có quy tắc ESLint ngăn lập trình viên viết thẻ `<h1>`–`<h6>` và `<p>` trần bên ngoài hệ thống Typography.

---

## 2. Solution (Giải pháp kiến trúc)
Xây dựng kiến trúc **Unified Typography System** gồm 4 trụ cột khép kín:
1. **Bảng điều khiển 1 nơi duy nhất (`src/styles/typography.css` + `@theme inline` trong `src/app/globals.css`)**:
   - Quản lý tập trung toàn bộ `font-size` và `line-height` của 10 cấp chữ ngữ nghĩa (bao gồm cơ chế tự động co giãn Mobile $\rightarrow$ Desktop cho nhóm tiêu đề lớn `display`, `h1..h3`).
   - Mở thêm weight `"600"` cho `JetBrains_Mono` trong `src/styles/fonts.ts`.
2. **Duy nhất 1 Component `<Text />` (`src/components/common/typography/Text.tsx`)**:
   - Xóa bỏ hoàn toàn `Heading.tsx` và `Price.tsx`.
   - Hỗ trợ 10 `variant` chuẩn Social/Marketplace hiện đại (`display`, `h1`, `h2`, `h3`, `subheading`, `body-lg`, `body = 15px`, `subtext = 14px`, `caption = 12px`, `overline = 11px`), ưu tiên độ đậm `600 (Semibold)` cho chữ nhấn tiếng Việt sắc nét.
   - Hỗ trợ đầy đủ bộ props trực giao: `variant`, `weight`, `color`, `align`, `lineClamp`, `truncate`, `tabular`, `strikethrough`, `font`, `as` (tự suy diễn thẻ HTML chuẩn SEO) và chuyển tiếp `ref` để mở đường cho tầng `<RichText />` ở các giai đoạn sau.
3. **Tách hàm tiện ích `formatCurrency` (`src/utils/format.ts`)**:
   - Định dạng tiền tệ thuần túy đa ngôn ngữ (`vi-VN` / `en-US`), tách biệt sạch sẽ khỏi tầng hiển thị chữ của `<Text tabular font="mono">`.
4. **Kỷ luật ESLint Governance (`eslint.config.mjs`)**:
   - Khóa thẻ trần `<h1>`–`<h6>` và `<p>` trong `src/app/**` và `src/modules/**` để đảm bảo 100% màn hình tuân thủ `<Text />`.

---

## 3. User Stories
- **US-01 (Single-Point Tuning)**: Là chủ dự án, khi tôi mở duy nhất file `src/styles/typography.css` và đổi `--typo-body-size` hoặc `--typo-subtext-size`, toàn bộ chữ chính/chữ phụ trên mọi màn hình của dự án lập tức cập nhật đồng bộ.
- **US-02 (Unified DX)**: Là lập trình viên, tôi chỉ cần import duy nhất `<Text />` từ `@/components/common` để viết mọi loại văn bản (tiêu đề, nội dung bài viết, username in đậm inline, chú thích mờ, giá sản phẩm thẳng cột, giá cũ gạch ngang) với gợi ý TypeScript đầy đủ.
- **US-03 (SEO & Semantic HTML)**: Là lập trình viên tối ưu SEO, tôi có thể viết `<Text as="h1" variant="h3">` để trang có đúng thẻ `<h1>` ngữ nghĩa nhưng mang kích thước tinh gọn `16px–17px` của ứng dụng hiện đại mà không cần đè CSS thủ công.
- **US-04 (Automated Governance)**: Là Tech Lead, khi bất kỳ ai viết nhầm thẻ `<h2>` hay `<p>` trần trong `src/app/**` hoặc `src/modules/**`, ESLint sẽ báo lỗi ngay lập tức và hướng dẫn chuyển sang `<Text />`.

---

## 4. Implementation Decisions

### 4.1. Module Dependency Map
```
src/styles/typography.css ──▶ src/app/globals.css (@theme inline: --text-typo-*)
                                      │
src/styles/fonts.ts ──────────────────┼──▶ src/components/common/typography/Text.tsx
                                      │               │
src/utils/format.ts (formatCurrency) ─┴───────────────┴──▶ src/app/** & src/modules/**
```

### 4.2. Shared Types & Component Interface (`src/components/common/typography/Text.tsx`)
```ts
export type TTextVariant =
  | "display"
  | "h1"
  | "h2"
  | "h3"
  | "subheading"
  | "body-lg"
  | "body"
  | "subtext"
  | "caption"
  | "overline";

export type TTextWeight = "regular" | "medium" | "semibold" | "bold";

export type TTextColor =
  | "default"
  | "muted"
  | "brand"
  | "danger"
  | "success"
  | "warning"
  | "info"
  | "inherit";

export type TTextAlign = "left" | "center" | "right";

export type TTextFont = "sans" | "heading" | "mono";

export type TTextLineClamp = 1 | 2 | 3 | 4;

export type TTextElement =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "p"
  | "span"
  | "div"
  | "label"
  | "strong"
  | "em";

export interface ITextProps extends Omit<React.HTMLAttributes<HTMLElement>, "color"> {
  as?: TTextElement;
  variant?: TTextVariant;
  weight?: TTextWeight;
  color?: TTextColor;
  align?: TTextAlign;
  font?: TTextFont;
  lineClamp?: TTextLineClamp;
  truncate?: boolean;
  tabular?: boolean;
  strikethrough?: boolean;
  ref?: React.Ref<HTMLElement>;
  children: React.ReactNode;
}
```

### 4.3. Bảng Token Trung Tâm (`src/styles/typography.css` & `src/app/globals.css`)
| Variant | CSS Size Variable (Mobile $\rightarrow$ `md: 768px`) | Line-Height Variable | Default Element | Default Font & Weight |
| :--- | :--- | :--- | :---: | :--- |
| `display` | `1.75rem (28px)` $\rightarrow$ `2.25rem (36px)` | `1.15` | `h1` | `font-heading font-bold` (`700`) |
| `h1` | `1.375rem (22px)` $\rightarrow$ `1.5rem (24px)` | `1.25` | `h1` | `font-heading font-bold` (`700`) |
| `h2` | `1.125rem (18px)` $\rightarrow$ `1.25rem (20px)` | `1.3` | `h2` | `font-heading font-semibold` (`600`) |
| `h3` | `1rem (16px)` $\rightarrow$ `1.0625rem (17px)` | `1.35` | `h3` | `font-heading font-semibold` (`600`) |
| `subheading` | `0.9375rem (15px)` | `1.4` | `h4` | `font-sans font-semibold` (`600`) |
| `body-lg` | `1.0625rem (17px)` | `1.5` | `p` | `font-sans font-normal` (`400`) |
| `body` | `0.9375rem (15px)` | `1.47` | `p` | `font-sans font-normal` (`400`) |
| `subtext` | `0.875rem (14px)` | `1.43` | `p` | `font-sans font-normal` (`400`) |
| `caption` | `0.75rem (12px)` | `1.35` | `span` | `font-sans font-normal` (`400`) |
| `overline` | `0.6875rem (11px)` | `1.2` | `span` | `font-sans font-semibold uppercase tracking-wider` (`600`) |

### 4.4. Migration Plan
- Xóa `src/components/common/typography/Heading.tsx` và `src/components/common/typography/Price.tsx`.
- Cập nhật toàn bộ 4 trang hiện có (`src/app/[locale]/(main)/page.tsx`, `following/page.tsx`, `login/page.tsx`, `register/page.tsx`) và `src/components/common/toast/Toaster.tsx` để dùng `<Text />` + `formatCurrency`.
- Cập nhật tài liệu quy chuẩn `.agents/rules/design-system.md`.

---

## 5. Testing Decisions
1. **Contract Test (`tests/types/typography-tokens.test.ts`)**: Đọc `src/styles/typography.css` và `src/app/globals.css` để xác nhận đủ 10 cặp biến `--typo-*-size` / `--typo-*-leading` được đăng ký đầy đủ vào `@theme inline`.
2. **Currency Formatter Unit Test (`tests/utils/format.test.ts`)**: Kiểm tra `formatCurrency` với `VND` (`vi-VN`) và `USD` (`en-US`), số âm, số `0`.
3. **Component & Vietnamese Diacritics Tests (`tests/components/typography.test.tsx` & `tests/integration/vietnamese-typography.test.tsx`)**: Kiểm tra toàn bộ 10 `variant`, suy diễn thẻ HTML mặc định vs ghi đè `as`, ghi đè `weight` / `color` / `font` không bị xung đột class nhờ `tailwind-merge`, `tabular` + `strikethrough`, `lineClamp` + `truncate`, và hiển thị chuỗi tiếng Việt phức tạp.
