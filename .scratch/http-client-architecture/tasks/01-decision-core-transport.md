# Decision 01: Core Isomorphic HTTP Transport & Contract Engine

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-10-14

## 1. Bối cảnh & Vấn đề
Dự án cần một kiến trúc HTTP Client phục vụ 30 lập trình viên làm việc song song và ~500k MAU trên nền Next.js 16 (App Router) + React 19. Cần tránh sự phân mảnh giữa Server và Client (như anti-pattern tách `serverApi` và `queryApi` của dự án cũ), tối ưu kích thước bundle (0 KB thư viện thừa), và tận dụng tối đa cơ chế Request Memoization / Data Cache của Next.js 16.

## 2. Các phương án đã cân nhắc
- **Option A (Selected)**: Unified Native `fetch` Engine (`httpClient` Isomorphic duy nhất) + Zod Schema Contract + TanStack Query.
- **Option B**: `ofetch` / `ky` Isomorphic Wrapper + Zod.
- **Option C**: OpenAPI Codegen (`openapi-fetch`) Isomorphic Client.

## 3. Quyết định đã chọn
Chọn **Option A**:
- Xây dựng **1 `httpClient` duy nhất** tại `src/networking/` dựa trên Web `fetch` chuẩn của Next.js 16.
- Các module (`src/modules/<domain>/services/api.ts`) chỉ khai báo hàm gọi API **1 lần duy nhất** và sử dụng được ở cả Server Components, Server Actions lẫn Client Hooks (`useAppQuery`, `useAppMutation`, `useAppInfinite`).
- Bên dưới `httpClient` tự động nhận diện môi trường thực thi (`typeof window === "undefined"`):
  - **Browser**: Sử dụng native `fetch` với `credentials: "include"` để trình duyệt tự đính kèm HTTP-only Cookie.
  - **Server**: Tự động nạp `next/headers` (qua dynamic import) để forward `Cookie` và `Accept-Language` của từng request sang Backend một cách hoàn toàn stateless (không bao giờ chia sẻ state giữa các requests của các user khác nhau).
