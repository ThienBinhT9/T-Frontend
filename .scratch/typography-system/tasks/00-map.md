# Wayfinder Map: Unified Typography & Text System (`typography-system`)

- **Effort Slug**: `typography-system`
- **Workflow**: [`.agents/workflows/epic-flow.md`](../../../.agents/workflows/epic-flow.md)
- **ADR**: [`docs/adr/0006-unified-typography-architecture.md`](../../../docs/adr/0006-unified-typography-architecture.md)
- **Trạng thái**: ✅ Phase 1 Completed — Toàn bộ 4 Decisions đã chốt (Chờ duyệt tại Approval Gate 1)

---

## 1. Destination (Đích Đến Cuối Cùng)

Xây dựng kiến trúc **Unified Typography System** chuẩn công nghiệp (lấy cảm hứng từ `IGDSText` của Instagram/Threads & Vercel Geist) cho toàn bộ dự án **Trendify**:
1. **Duy nhất 1 Component `<Text />` (`src/components/common/typography/Text.tsx`)**: Xóa bỏ hoàn toàn `Heading.tsx` và `Price.tsx` cũ. Mọi văn bản từ Đại tiêu đề, Tiêu đề mục, Subheading, Nội dung bài đăng, Bình luận, Chú thích, Nhãn in hoa, Chữ nhấn đậm inline, cho tới Giá tiền / Con số thẳng cột (`tabular`) đều dùng chung `<Text />`.
2. **Thang đo 10 `variant` chuẩn Social + Marketplace hiện đại**:
   - `display` (`28px` $\rightarrow$ `36px`, Bold 700, `Plus Jakarta Sans`)
   - `h1` (`22px` $\rightarrow$ `24px`, Bold 700, `Plus Jakarta Sans`)
   - `h2` (`18px` $\rightarrow$ `20px`, Semibold 600, `Plus Jakarta Sans`)
   - `h3` (`16px` $\rightarrow$ `17px`, Semibold 600, `Plus Jakarta Sans`)
   - `subheading` (`15px`, Semibold 600, `Be Vietnam Pro`)
   - `body-lg` (`17px`, Regular 400, `Be Vietnam Pro`)
   - `body` (`15px`, Regular 400, `Be Vietnam Pro` — cỡ chữ chính mặc định toàn App)
   - `subtext` (`14px`, Regular 400, `Be Vietnam Pro` — cỡ chữ phụ toàn App)
   - `caption` (`12px`, Regular 400, `Be Vietnam Pro`)
   - `overline` (`11px`, Semibold 600, Uppercase, `Be Vietnam Pro`)
3. **"Vặn 1 nút đổi toàn dự án" (`src/styles/typography.css` + `@theme inline` trong `globals.css`)**:
   - Mọi thông số `font-size` và `line-height` của 10 nấc được quản lý tập trung tại `src/styles/typography.css` và nối vào `@theme inline` của Tailwind CSS v4.
   - Bổ sung weight `"600"` cho `JetBrains_Mono` trong `src/styles/fonts.ts` để hiển thị số đậm sắc nét thật 100%.
4. **Bộ Props đa chiều & Hàm `formatCurrency`**:
   - Hỗ trợ `variant`, `weight`, `color`, `align`, `lineClamp`, `truncate`, `tabular`, `strikethrough`, `font`, và `as` (tự suy ra thẻ HTML chuẩn SEO `h1..h4`, `p`, `span` hoặc ghi đè tùy ý).
   - Tách hàm format tiền tệ thuần túy sang `src/utils/format.ts` (`formatCurrency`).
5. **Kỷ luật ESLint Governance (`eslint.config.mjs`) & Di cư 100%**:
   - Chặn viết thẻ trần `<h1>`–`<h6>` và `<p>` trong `src/app/**` và `src/modules/**` (giữ tự do `<span>` cho icon/badge wrapper).
   - Migrate sạch 100% các trang hiện có, component và bộ test sang `<Text />`.

---

## 2. Danh Sách Decision Tickets (5/5 Resolved)

| ID | Chủ đề quyết định | Quyết định đã chốt | File | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| **01** | Hình thái Component API | Phương án A: Xóa `Heading.tsx` & `Price.tsx`, quy hoạch 100% về duy nhất `<Text />` | [01-decision-unified-component-api.md](./01-decision-unified-component-api.md) | ✅ Resolved |
| **02** | Hệ thang đo `variant`, cỡ chữ & độ đậm chuẩn | Phương án A: Thang 10 variants hiện đại (`body = 15px`, `subtext = 14px`, `caption = 12px`, ưu tiên `600 Semibold`) | [02-decision-semantic-type-scale.md](./02-decision-semantic-type-scale.md) | ✅ Resolved |
| **03** | Cơ chế CSS Typography Tokens & Bộ Props `<Text />` | Phương án A: Bảng điều khiển 1 nơi tại `src/styles/typography.css` nối `@theme inline` + Bộ Props đa chiều | [03-decision-css-tokens-and-props.md](./03-decision-css-tokens-and-props.md) | ✅ Resolved |
| **04** | ESLint Governance, `formatCurrency` & Di cư code cũ | Phương án A: ESLint cấm `<h1>..<h6>` & `<p>` trần ở App/Modules + Tạo `src/utils/format.ts` + Migrate 100% | [04-decision-eslint-governance-and-migration.md](./04-decision-eslint-governance-and-migration.md) | ✅ Resolved |
| **05** | Phân tầng `<RichText />` (`@mention`, `#hashtag`, `"Xem thêm"`) | Phương án C: Tách thành tầng Client bọc ngoài `<Text />`, để dành cho giai đoạn sau; `<Text />` hỗ trợ sẵn `ref` để mở đường | [05-decision-richtext-deferred-layer.md](./05-decision-richtext-deferred-layer.md) | ✅ Resolved |

---

## 3. Fog of War (Vùng Chưa Xác Định)
- ✅ **Fog Cleared (0 vùng mù):** Toàn bộ 5 quyết định kiến trúc đã được thống nhất 100%.
