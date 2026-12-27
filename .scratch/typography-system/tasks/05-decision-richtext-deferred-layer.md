# Decision 05: Phân Tầng `<RichText />` (`@mention`, `#hashtag`, `"Xem thêm"`) Sang Giai Đoạn Sau

- **Trạng thái**: ✅ Resolved
- **Lựa chọn**: **Option C** — Tách `<RichText />` thành tầng Client Component độc lập bọc bên ngoài `<Text />` và **chưa triển khai trong Epic hiện tại** (sẽ làm khi xây dựng Module Feed / Marketplace UGC).

## Lý do cốt lõi & Thiết kế Mở Đường Sẵn (Future-Proofing)
1. Giữ `<Text />` hoàn toàn tinh gọn, 100% tương thích Server Component (0KB Client JS).
2. **Mở đường sẵn ngay trong `<Text />`**: Thiết kế `<Text />` hỗ trợ nhận `ref` (`React.forwardRef` hoặc prop `ref` chuẩn React 19) và export đầy đủ `ITextProps` / `TTextVariant`. Nhờ vậy, khi triển khai `<RichText />` sau này, `<RichText />` chỉ việc bọc `<Text ref={containerRef} variant="body" lineClamp={4}>` để đo `scrollHeight > clientHeight` cho nút `"Xem thêm"` và ăn chung 100% cỡ chữ từ `typography.css` mà **không phải sửa lại 1 dòng nào của `<Text />`**!
