# UI Primitives, 2-Tier OKLCH Design System & Accessibility (A11y)

Quy chuẩn hệ thống màu sắc 2 tầng OKLCH, chữ viết thống nhất `<Text />`, thành phần giao diện dùng chung và khả năng tiếp cận (A11y) cho dự án Trendify (Tailwind CSS v4).
Tham chiếu: `docs/adr/0006-unified-typography-architecture.md`, `docs/learn/02-theme-engine-architecture-deep-dive.md`, `docs/learn/03-font-system-architecture-deep-dive.md` và `eslint.config.mjs`.

---

## 1. Hệ Thống Màu 2 Tầng OKLCH (2-Tier Color Tokens — ESLint Enforced)

- **Tier 1 (`src/styles/primitives.css`)**: Bảng màu gốc OKLCH (`--primitive-sage-*`, `--primitive-neutral-*`, `--primitive-danger-*`, `--primitive-warning-*`, `--primitive-info-*`). **CẤM** tham chiếu trực tiếp biến primitive trong UI component.
- **Tier 2 (`src/styles/semantic.css` & `src/app/globals.css`)**: Semantic tokens tự động thích ứng mượt giữa Light và Dark mode.
- **ESLint Governance**: Cấm tuyệt đối mã màu hex tùy tiện (`bg-[#...]`, `text-[#...]`, `border-[#...]`) trong `className` hoặc `cn()`.

| Semantic Class | Mục đích sử dụng chuẩn |
|---|---|
| `bg-background`, `text-foreground` | Nền trang chính & màu chữ mặc định |
| `bg-card`, `text-card-foreground` | Bề mặt nổi (Card bài viết, thẻ sản phẩm, hộp thoại) |
| `bg-primary`, `text-primary-foreground` | Nút hành động chính CTA (Deep Moss / Sage) |
| `bg-secondary`, `text-secondary-foreground` | Nút phụ, nhãn trạng thái nhẹ (Sage Pastel) |
| `bg-muted`, `text-muted-foreground` | Vùng nền phụ, skeleton, chữ mô tả phụ |
| `bg-accent`, `text-accent-foreground` | Trạng thái hover / active của mục chọn |
| `bg-destructive`, `text-destructive-foreground` | Hành động xóa, cảnh báo lỗi nghiêm trọng |
| `border-border`, `ring-ring` | Đường viền mặc định & vòng focus bàn phím |

---

## 2. Hệ Thống Typography Thống Nhất (`<Text />` — ESLint Enforced)

1. **Bộ 3 Font vật lý tập trung tại `src/styles/fonts.ts`** (ESLint cấm import `next/font/*` ở nơi khác):
   - `--font-sans`: **Be Vietnam Pro** (nội dung chính, tối ưu dấu tiếng Việt).
   - `--font-heading`: **Plus Jakarta Sans** (tiêu đề hiện đại).
   - `--font-mono`: **JetBrains Mono** (giá tiền, mã đơn, số liệu biến động).
2. **Component duy nhất `<Text />` từ `@/components/common`** (`0KB` Client JS; thang chữ cấu hình tại `src/styles/typography.css`):
   - **ESLint cấm** viết thẻ `<h1>`–`<h6>` và `<p>` trần trong `src/app/**` và `src/modules/**`.
   - 10 `variant`: `"display" | "h1" | "h2" | "h3" | "subheading" | "body-lg" | "body" | "subtext" | "caption" | "overline"` (tự suy diễn thẻ ngữ nghĩa `h1`–`h4`, `p`, `span`; có thể ghi đè qua `as`).
   - Props trực giao: `weight`, `color`, `align`, `font`, `lineClamp`, `truncate`, `tabular`, `strikethrough`.
   - **Giá tiền & con số**: Bắt buộc dùng `<Text font="mono" tabular>` (thêm `strikethrough` cho giá gốc gạch ngang).

---

## 3. UI Primitives, Toast & Responsive Primitives

- **Base UI Atoms (`src/components/ui/`)**: Tái sử dụng tối đa `button.tsx`, `card.tsx`, `badge.tsx`, `theme-toggle.tsx` và hàm ghép class `cn()` (`src/components/ui/utils.ts`).
- **Thông báo Toast (`appToast`)**: Mọi thông báo phản hồi người dùng phải gọi `appToast` từ `@/components/common` (**ESLint cấm** import trực tiếp thư viện `sonner`).
- **Điều hướng**: Quy tắc sử dụng `<AppLink>` và `<ExternalLink>` tuân theo [routing-and-i18n.md](./routing-and-i18n.md); ranh giới Hydration của Theme & Breakpoint tuân theo [nextjs-and-performance.md](./nextjs-and-performance.md).

---

## 4. Khả Năng Tiếp Cận (Accessibility — A11y) & Chuẩn Tương Tác

1. **Nhãn ngữ nghĩa cho Icon & Thứ tự Heading:**
   - Mọi nút bấm chỉ chứa biểu tượng (`lucide-react`) **bắt buộc** có `aria-label` đa ngôn ngữ mô tả rõ hành động; các icon trang trí đi kèm văn bản phải gắn `aria-hidden="true"`.
   - Giữ thứ tự tiêu đề trên trang liền mạch (`h1` → `h2` → `h3`), không nhảy bậc tùy tiện.
2. **Bàn phím, Focus Trap & Vùng chạm Mobile (`≥ 44px`):**
   - Mọi phần tử tương tác phải điều hướng được bằng `Tab` / `Shift+Tab`, kích hoạt bằng `Enter` / `Space`, hiển thị rõ `focus-visible:ring-ring`; Modal/Drawer phải bẫy focus bên trong, đóng bằng `Escape` và trả focus về nút kích hoạt ban đầu.
   - Kích thước vùng chạm tối thiểu trên viewport Mobile (`375px`) đạt `≥ 44px × 44px`.
3. **Form Validation & Độ tương phản:**
   - Ô nhập liệu khi có lỗi phải gắn `aria-invalid={true}` và nối tới dòng báo lỗi qua `aria-describedby`. Đảm bảo độ tương phản màu semantic OKLCH đạt chuẩn WCAG AA ở cả chế độ Light và Dark.
