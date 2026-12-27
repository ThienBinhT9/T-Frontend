# Decision 03: Đường Đi Request & Same-Origin Rewrite

- **Trạng thái**: ✅ Resolved (Cập nhật 2026-10-31 sang Same-Origin Rewrite + Dual-Mode BE)
- **Ngày chốt**: 2026-10-31
- **Người chốt**: User (Option A)

## 1. Bối cảnh
Khi Backend đã hỗ trợ Dual-Mode (`Authorization: Bearer` + `Cookie: access_token`), Web cần một cơ chế định tuyến để:
- Server Component gọi BE nhanh nhất.
- Client Component gọi BE kèm `HttpOnly` cookie tự động mà không vướng CORS Preflight (`OPTIONS`), không lệch domain giữa Local / Preview / Production, và không tốn CPU/RAM của Node.js Route Handler.

## 2. Các phương án đã cân nhắc
- **Option A (Selected — Same-Origin Rewrite qua `next.config.ts`)**: Khai báo `rewrites()` `/api/v1/:path*` → `${API_URL}/:path*` trong `next.config.ts`. Trình duyệt tự đính kèm `Cookie: access_token` cùng origin; tầng hạ tầng Next.js chuyển tiếp stream thẳng tới BE; Server Component gọi thẳng `${API_URL}` kèm `Bearer`.
- **Option B (Subdomain CORS `api.trendify.com` + `Domain=.trendify.com`)**: Gọi trực tiếp subdomain kèm `credentials: "include"`. Nhược điểm: phát sinh CORS Preflight (`OPTIONS`) cho mọi mutation, khó đồng bộ cookie trên môi trường preview (`*.vercel.app`), mở rộng phạm vi cookie ra toàn bộ subdomain.
- **Option C (Route Handler BFF `src/app/api/v1/[...path]/route.ts`)**: Tốn CPU/RAM Node.js cho mỗi request client, phải tự xử lý header/stream phức tạp.

## 3. Quyết định
Chọn **Option A (Same-Origin Rewrite qua `next.config.ts` + Dual-Mode BE)**:

| Loại request | Đường đi | Cách truyền Token |
|---|---|---|
| Browser mở trang / chuyển trang | `proxy.ts` → `page.tsx` (RSC) | Browser tự gửi `Cookie` |
| Server Component / Server Action gọi BE | `serverAdapter` gọi thẳng `${API_URL}` | Header `Authorization: Bearer <accessToken>` (đọc từ cookie) |
| Client Component gọi API | `browserAdapter` gọi `/api/v1/*` → `next.config.ts` `rewrites()` → `${API_URL}` | Browser tự gửi `Cookie: access_token` (BE đọc từ cookie) |
| Upload ảnh/video lớn (10MB–100MB) | Xin Presigned URL qua `/api/v1/*` → Browser `PUT` thẳng lên Storage/CDN (S3/R2) | Presigned URL |
| File tĩnh (`_next/static`, ảnh, font) | Không qua `proxy.ts` (loại bằng `matcher`) | Không cần |

## 4. Lý do
- Loại bỏ hoàn toàn file `src/app/api/v1/[...path]/route.ts`.
- 0ms JS overhead cho các request API từ Client Component khi token còn hạn; không có CORS Preflight (`OPTIONS`).
- Hoạt động đồng nhất 100% trên Localhost, Vercel Preview và Production.
