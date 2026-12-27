# Ticket T01: Core Route Registry & Auto-Inference `buildPath` (Params Only)

- **Mã ticket:** `T01`
- **Trạng thái:** ✅ Completed (2026-10-13)
- **Mục tiêu:** Xây dựng lõi `defineRoute` tối giản, type system tự suy luận params từ pattern `[param]`, trả về `TAppHref` branded type, và danh mục `APP_ROUTES` cho tất cả các modules.
- **Phạm vi tinh giản:** Chỉ tập trung vào Dynamic Params. Các phần `searchParams`, `hash` được tách riêng để xem xét sau.

---

## 1. Layers Đã Triển Khai (Vertical Slice)

- **Types (`src/types/routes.ts`):**
  - Đã xuất bản: `TAppHref`, `TRouteAccess`, `TExtractParams<T>`, `THasParams<T>`, `TPrettify<T>`, `IRouteDefinition`.
  - Thuần túy TypeScript, không phụ thuộc Zod hay thư viện ngoài.
- **Logic Core (`src/utils/routes.ts`):**
  - `defineRoute()` tạo Route Descriptor (~30 dòng code).
  - Method `buildPath({ params })` tự động thay thế `[param]`, encode URI, và cast sang `TAppHref`.
  - Route tĩnh gọi `buildPath()` không cần tham số.
- **Module Routes (`src/modules/*/routes.ts`):**
  - Khai báo routes chuẩn cho: `auth`, `feed`, `marketplace`, `profile`, `settings`.
- **Aggregator (`src/config/routes.ts`):**
  - Export `APP_ROUTES` và mảng phẳng `ROUTE_LIST` phục vụ Proxy và Contract test.
- **Tests Đã Hoàn Thành:**
  - `tests/routes/define-route.test.ts`: 4/4 tests passed (Static route, dynamic single param, multiple params, URI encoding).

---

## 2. Acceptance Criteria (Đã Verify)

- [x] `npx tsc --noEmit` pass 0 lỗi.
- [x] Route tĩnh gọi `buildPath()` không yêu cầu truyền `params`.
- [x] Route có `[param]` bắt buộc phải truyền đúng tên param trong TypeScript.
- [x] `buildPath()` trả về branded type `TAppHref`.
- [x] 100% unit tests trong `tests/routes/define-route.test.ts` pass xanh.
