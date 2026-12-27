# Decision 03: Chiến lược Runtime Zod Validation & Lớp Chắn Đổi Backend (Anti-Corruption Layer)

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-10-14

## 1. Bối cảnh & Vấn đề
Với 30 lập trình viên cùng làm việc và yêu cầu **dễ dàng thay đổi Backend** mà không làm gãy tầng giao diện (UI), việc chỉ dùng TypeScript generics (`httpClient.get<IUser>()`) không kiểm tra được dữ liệu thực tế lúc chạy (runtime) và khiến UI bị phụ thuộc cứng vào tên trường của Backend. Ngược lại, nếu dùng Zod `parse()` chặn cứng 100% ở Production, chỉ cần Backend lệch 1 trường phụ không quan trọng cũng có thể làm sập giao diện của 500k users.

## 2. Các phương án đã cân nhắc
- **Option A (Selected)**: Zod Schema + `.transform()` làm Lớp Chắn (Anti-Corruption Layer) tại `services/schema.ts`, kết hợp chế độ kiểm tra thông minh trong `httpClient` (`Strict Fail-Fast` ở Dev/Test, `Soft-Warn + Graceful Fallback` ở Production).
- **Option B**: Strict Parse chặn cứng 100% ở cả Production.
- **Option C**: Chỉ dùng TypeScript Interface tĩnh, không kiểm tra runtime bằng Zod.

## 3. Quyết định đã chọn
Chọn **Option A**:
1. **Anti-Corruption Layer tại `src/modules/<domain>/services/schema.ts`**:
   - Mọi dữ liệu từ Backend đi vào ứng dụng đều qua Zod schema của module đó.
   - Sử dụng `.transform()` (hoặc hàm mapper đi kèm schema) để chuyển đổi cấu trúc JSON thô của Backend sang Domain Model chuẩn của Frontend. Khi đổi Backend, chỉ cần cập nhật `endpoints.ts` và `schema.ts` của module, toàn bộ UI Components không phải sửa đổi.
2. **Chiến lược thực thi Validation theo môi trường trong `httpClient`**:
   - **Môi trường `development` & `test`**: Dùng `safeParse` và **throw `AppApiError` (`API_CODE.SCHEMA_VALIDATION_ERROR`) ngay lập tức** nếu dữ liệu trả về không khớp schema, giúp 30 devs phát hiện sai lệch hợp đồng API ngay lúc đang code hoặc chạy CI.
   - **Môi trường `production`**: Dùng `safeParse`; nếu thất bại, ghi nhận cảnh báo qua tầng Telemetry (kèm `endpoint`, `traceId` và danh sách trường bị lệch, không lộ PII) đồng thời fallback trả về dữ liệu (hoặc áp dụng `.catch()` trên các trường phụ) để giao diện của người dùng không bị sập trắng trang vì lỗi nhỏ ở trường phụ.
   - Cho phép bật cờ `strictSchema: true` trên từng request nhạy cảm (như Checkout / Payment / Auth) nếu bắt buộc phải chặn cứng ngay cả trên Production.
