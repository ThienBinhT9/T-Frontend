# Ticket T03: Edge Proxy Matching Engine, Route Groups & 2-Way CI Contract Test

- **Mã ticket:** `T03`
- **Trạng thái:** ✅ Completed (2026-10-14)
- **Mục tiêu:** Xây dựng engine so khớp route tốc độ cao cho Proxy, tích hợp auth guard tự động từ Registry, chuẩn hóa cấu trúc Route Groups và tạo Contract Test 2 chiều trong CI (Phần rewrite `/@username` tạm thời hoàn tác theo yêu cầu).
- **Blocked by:** `T01`

---

## 1. Layers Thay Đổi (Vertical Slice)

- **Matcher Utility (`src/utils/routes/matcher.ts`):**
  - Hàm `compileRouteMatchers(routes)`:
    - Tạo `Map` chứa tất cả static paths để lookup $O(1)$ (< 0.005 micro-seconds).
    - Tạo danh sách Regex cho dynamic paths có `[param]` (thay `[param]` bằng `([^/]+)`), sắp xếp theo độ ưu tiên (Specificity: nhiều segment tĩnh hơn, ít param hơn, dài hơn).
    - Trả về `{ matchStaticRoute, matchDynamicRoute, findMatchingRoute }`.
- **Edge Proxy (`src/proxy.ts`):**
  - Tích hợp matcher engine thay thế cho `matchesRoute` cũ.
  - Tự động áp dụng access policy (`public`, `guest`, `private`) dựa trên metadata của route đã match.
  - Chặn người chưa đăng nhập vào route `private` (redirect về `/login?callbackUrl=...`).
  - Chuyển hướng người đã đăng nhập khi vào route `guest` (redirect về `/`).
- **Filesystem & Route Groups (`src/app/[locale]`):**
  - Thiết lập Route Groups:
    - `src/app/[locale]/(auth)`: Dùng `AuthLayout`.
    - `src/app/[locale]/(main)`: Dùng `AppLayout`.
    - `src/app/[locale]/(main)/page.tsx`: Feed Home page (`/`).
    - `src/app/[locale]/(main)/following/page.tsx`: Following page (`/following`).
    - `src/app/[locale]/(auth)/login/page.tsx`: Login page (`/login`).
    - `src/app/[locale]/(auth)/register/page.tsx`: Register page (`/register`).
- **Tests Đã Hoàn Thành (69/69 passed across 20 files):**
  - `tests/proxy/matcher.test.ts`: Test match static path, dynamic path, match thứ tự ưu tiên, kiểm tra quyền truy cập.
  - `tests/proxy/proxy-rewrite.test.ts`: Test Auth guard (`private` -> redirect sang `/login`, `guest` -> redirect về `/`).
  - `tests/routes/route-contracts.test.ts`: Test 2 chiều quét filesystem `src/app/[locale]/**/page.tsx` và đối chiếu với `APP_ROUTES` trong Registry. Báo lỗi nếu thiếu khai báo hoặc khai báo trỏ vào page không tồn tại.

---

## 2. Acceptance Criteria (Tiêu Chí Nghiệm Thu)
- [x] Truy cập trang private mà chưa login -> Proxy tự động redirect về trang login kèm `callbackUrl`.
- [x] Đã đăng nhập truy cập trang guest -> Proxy tự động redirect về `/`.
- [x] Contract test trong `tests/routes/route-contracts.test.ts` pass xanh khi tất cả page và descriptor khớp nhau 100% (4 routes - 4 pages).
- [x] 100% tests cho Proxy và Matcher pass xanh (69/69 tests).
- [x] `next build` biên dịch thành công toàn bộ Route Groups và static routes.
