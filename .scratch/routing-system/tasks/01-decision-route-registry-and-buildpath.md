# Decision 01: Nguồn Sự Thật Duy Nhất Cho Route & Kiến Trúc `buildPath`

- **Trạng thái:** ✅ Resolved (2026-10-13)
- **Chủ đề:** Cách định nghĩa route, lưu trữ metadata (access, pattern) và cơ chế sinh URL (`buildPath`) type-safe.

---

## 1. Bối Cảnh & Vấn Đề
Ở quy mô 30 dev và chuẩn bị mở rộng lên hàng trăm route:
- Hiện trạng: Route bị phân mảnh ở `src/app/**/page.tsx`, `ROUTES` (string constants phẳng), và `ROUTER_ACCESS` trong `src/config/routes.ts`.
- Khi dev viết code: thường tự nối chuỗi `"/products/" + id` hoặc dùng string trực tiếp trong `<Link href="/login">`. Rủi ro vỡ link (404) rất cao.

---

## 2. Quyết Định Được Thông Qua: Option C (Route Descriptor Registry Phân Tán)

1. **Cú pháp pattern:** Sử dụng `[param]` chuẩn filesystem của Next.js (thay vì `:param`).
2. **Auto-inference Type:** Kiểu dữ liệu `params` được suy luận tự động 100% từ template literal types của `path`. Không bắt dev phải khai báo lặp lại generic hay Zod cho path params.
3. **Branded Type `TAppHref`:** Hàm `buildPath` trả về `TAppHref`. Chỉ URL đi qua `buildPath` mới được xem là hợp lệ, cấm truyền string trần vào hệ thống navigation.
4. **Ownership:** Mỗi module tự sở hữu `src/modules/<module>/routes.ts`. `src/config/routes.ts` gom lại thành `APP_ROUTES` và mảng phẳng `ROUTE_LIST` phục vụ Edge Proxy và Sitemap.
5. **Hỗ trợ `searchParams` và `hash`:** Tích hợp sẵn Zod schema cho `searchParams` và trường tùy chọn `hash?: string` phục vụ deep-linking/anchor scrolling.
