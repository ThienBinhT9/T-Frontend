# Decision 01: Hình Thái Component API — Unified `<Text />`

- **Trạng thái**: ✅ Resolved
- **Lựa chọn**: **Option A** — Xóa bỏ hoàn toàn `Heading.tsx` và `Price.tsx`, quy hoạch 100% văn bản trên toàn dự án về duy nhất 1 component `<Text />`.

## Lý do cốt lõi
1. Xóa bỏ sự nhập nhằng giữa `<Heading>` và `<Text>` trên giao diện ứng dụng hiện đại (nơi ranh giới giữa tiêu đề nhỏ và chữ thường in đậm rất gần nhau, giống kiến trúc `IGDSText` của Instagram/Threads).
2. Tách rời hoàn toàn **Thẻ HTML phục vụ SEO (`as`)** và **Hình dáng thị giác (`variant`)**: mặc định tự chọn thẻ chuẩn (`h1` $\rightarrow$ `<h1>`, `body` $\rightarrow$ `<p>`, `caption` $\rightarrow$ `<span>`), đồng thời cho phép `<Text as="h1" variant="h3">` mà không phải ghi đè class chắp vá.
3. Tách riêng trách nhiệm định dạng dữ liệu số tiền (`formatCurrency`) ra khỏi trách nhiệm hiển thị chữ số thẳng hàng (`tabular` / `font="mono"`).
