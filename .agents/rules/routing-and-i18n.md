# Routing Registry, Proxy Access Tiers & Internationalization (`next-intl`)

Quy chuẩn đăng ký định tuyến tập trung, phân tầng quyền truy cập trang, thành phần điều hướng `<AppLink>` và đa ngôn ngữ (`vi` / `en` + định dạng Ngày giờ/Tiền tệ) cho dự án Trendify.
Tham chiếu: `docs/adr/0001-i18n-architecture.md`, `docs/adr/0002-route-descriptor-registry.md`, `src/config/routes.ts`, `src/config/i18n.ts` và `eslint.config.mjs`.

---

## 1. Route Descriptor Registry (Không Hardcode Đường Dẫn)

1. **Khai báo tại Module (`src/modules/<module>/routes.ts`):** Mọi trang mới phải định nghĩa trong `<MODULE>_ROUTES` kèm `path` và `access: TRouteAccess` (`"public" | "guest" | "private"`).
2. **Đăng ký tập trung (`src/config/routes.ts`):** Gom vào `APP_ROUTES` để tự động sinh `routeMatcher` dùng chung cho `src/proxy.ts` và `browserAdapter`.
3. **Ba tầng quyền truy cập trang (`TRouteAccess`):**
   - `"public"`: Mở cho cả `Anonymous User` lẫn `Standard User` (khi hành động cần quyền hoặc hết hạn phiên sẽ bật **Auth Dialog tại chỗ**).
   - `"private"`: Bắt buộc đăng nhập (`src/proxy.ts` tự động chặn và redirect về `/login?callbackUrl=...`).
   - `"guest"`: Chỉ dành cho khách chưa đăng nhập (`/login`, `/register`); nếu đã có phiên hợp lệ sẽ tự động chuyển về `ROUTER_REDIRECTS.authenticated`.

---

## 2. Thành Phần Điều Hướng Chuẩn (`<AppLink>` & `useAppRouter` — ESLint Enforced)

- **ESLint cấm** import trực tiếp `next/link` hoặc `next-intl/navigation` ở tầng tính năng.
- **Điều hướng bằng JSX:** Bắt buộc dùng `<AppLink>` (link nội bộ tự động gắn locale `/vi` hoặc `/en`) và `<ExternalLink>` (link ngoài tự gắn `rel="noopener noreferrer"`) từ `@/components/common`.
- **Điều hướng bằng code (Imperative):** Dùng `useAppRouter` từ `@/hooks/useAppRouter` hoặc helpers từ `@/utils/navigation` (lưu ý router của `next-intl` tự cộng locale nên truyền đường dẫn đã bóc locale, kiểm chứng `callbackUrl` qua `resolveSafeCallbackUrl` theo [security-and-auth.md](./security-and-auth.md)).

---

## 3. Từ Điển Đa Ngôn Ngữ (`vi` & `en` — Đồng Bộ Tuyệt Đối 1-1)

- Hỗ trợ Tiếng Việt (`vi` — mặc định) và Tiếng Anh (`en`) với `localePrefix: "always"` tại `src/config/i18n.ts`.
- **Phân vùng lưu trữ:**
  - Dùng chung toàn ứng dụng: `src/locales/trendify.vi.json` & `trendify.en.json` (namespace `common`).
  - Riêng từng module: `src/modules/<module>/locales/<module>.vi.json` & `<module>.en.json` (đăng ký loader vào `sources` trong `src/config/i18n.ts`).
- **Luật bất biến:** Cấm hardcode chuỗi giao diện người dùng trong JSX; thêm/sửa key ở `.vi.json` bắt buộc cập nhật đồng thời đúng cấu trúc và biến nội suy `{count}` sang `.en.json` trong cùng một ticket.

---

## 4. Định Dạng Ngày Giờ, Tiền Tệ & Con Số Chống Hydration Mismatch

- Cấu hình gốc tại `src/config/i18n.ts` khóa cứng múi giờ `timeZone: "Asia/Ho_Chi_Minh"`.
- **CẤM** gọi `new Date().toLocaleDateString()` hay `toLocaleTimeString()` không truyền múi giờ cố định trong quá trình render vì lệch giờ UTC trên Server và giờ địa phương trên trình duyệt sẽ gây **Hydration Mismatch**.
- Khi hiển thị ngày tháng, thời gian tương đối (*"2 giờ trước"*) hoặc giá tiền theo ngôn ngữ (`VND` / `USD`), ưu tiên dùng `useFormatter()` (Client/RSC) hoặc `getFormatter()` (Async RSC) của `next-intl` kết hợp `<Text font="mono" tabular>` cho con số.
