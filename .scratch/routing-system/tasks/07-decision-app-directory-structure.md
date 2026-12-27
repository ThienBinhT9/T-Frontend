# Decision 07: Kiến Trúc Phân Chia Thư Mục `src/app/[locale]` (Route Groups & Thin Page Pattern)

- **Trạng thái:** ✅ Resolved (2026-10-13)
- **Chủ đề:** Tổ chức thư mục `src/app/[locale]` bằng Route Groups và kết nối với Modular Architecture.

---

## 1. Bối Cảnh & Vấn Đề
- Tránh biến thư mục `src/app` thành bãi rác chứa business logic, bảo vệ kiến trúc `src/modules/*`.
- Phân tách Layout rõ ràng, chống giật cục màn hình (CLS) và bảo toàn trạng thái Navigation Shell khi chuyển trang.

---

## 2. Quyết Định Được Thông Qua: Option B (Route Groups Tách Biệt Layout + Thin Page Pattern)

1. **Route Groups:**
   - `src/app/[locale]/(auth)`: Chứa các trang xác thực (`/login`, `/register`), dùng `<AuthLayout />` (giao diện tối giản căn giữa).
   - `src/app/[locale]/(main)`: Chứa các trang ứng dụng chính (`/feed`, `/marketplace`, `/profile`, `/settings`), dùng `<AppLayout />` (Header, Sidebar, Bottom Navigation).
   - `src/app/[locale]/(standalone)`: Dành cho các trang toàn màn hình không có shell (Onboarding, Fullscreen Checkout).
2. **Quy tắc Thin Page (Dưới 15 dòng code):**
   - File `page.tsx` trong `src/app` chỉ làm nhiệm vụ lấy `params`/`searchParams`, validate qua Zod contract của route, rồi chuyển tiếp vào Page Component thực sự trong `src/modules/<module>/pages/`.
