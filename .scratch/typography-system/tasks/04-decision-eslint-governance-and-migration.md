# Decision 04: Hàng Rào ESLint Khóa Thẻ Chữ Trần & Chiến Lược Di Cư

- **Trạng thái**: ✅ Resolved
- **Lựa chọn**: **Option A** — Cấm thẻ trần `<h1>`–`<h6>` và `<p>` trong `src/app/**` và `src/modules/**` qua ESLint (giữ tự do `<span>` cho icon/badge wrapper), tạo `src/utils/format.ts` (`formatCurrency`), và di cư 100% các file hiện có sang `<Text />`.

## Lý do cốt lõi
1. Đảm bảo 100% tiêu đề và đoạn văn trên mọi màn hình tương lai bắt buộc đi qua `<Text />`, giúp cơ chế "chỉnh 1 nơi ăn toàn app" không bao giờ bị vô hiệu hóa bởi các thẻ `<p>` / `<h2>` tự phát.
2. Không cấm cứng thẻ `<span>` để tránh gây cảnh báo giả trên các phần tử trang trí/icon nhỏ.
3. Dọn sạch hoàn toàn nợ kỹ thuật ngay khi số lượng trang còn ít.
