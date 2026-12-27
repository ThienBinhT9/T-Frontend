# Decision 05: Matching Engine Trong Edge Proxy (Auth Guard Tại Middleware)

- **Trạng thái:** ✅ Resolved (2026-10-13)
- **Chủ đề:** Làm thế nào để Proxy middleware (`src/proxy.ts`) so khớp URL động (dynamic routes) và kiểm tra quyền (`public`, `guest`, `private`) với độ trễ micro-seconds cho 500k MAU?

---

## 1. Bối Cảnh & Vấn Đề
- Khắc phục lỗ hổng bảo mật của hàm `startsWith` không khớp được dynamic route `[param]`.
- Loại bỏ nguy cơ lọt quyền khi dev tạo route mới nhưng quên khai báo trong middleware.
- Tối ưu hóa tốc độ matching tại Edge Runtime để không làm chậm TTFB.

---

## 2. Quyết Định Được Thông Qua: Option B (Pre-compiled Matchers từ Registry)

1. **Pre-compilation tại Edge Startup:**
   - Biên dịch `ROUTE_LIST` 1 lần duy nhất lúc khởi động Edge Container thành 2 tầng tra cứu:
     - **Tầng 1 (Static Set):** Đưa toàn bộ static route (`/login`, `/register`, `/settings`...) vào `Set` để tra cứu $O(1)$ tức thì (< 0.005 micro-seconds).
     - **Tầng 2 (Sorted Dynamic Matchers):** Tự động chuyển các route có `[param]` thành Regex `([^/]+)` biên dịch sẵn, sắp xếp theo độ ưu tiên cụ thể trước, wildcard sau.
2. **Tự động áp dụng Access Policy:**
   - Đọc trực tiếp `route.access` (`public`, `guest`, `private`) từ kết quả match để điều hướng (redirect to login hoặc redirect to home) mà không cần hardcode bất kỳ danh sách URL nào trong `proxy.ts`.
