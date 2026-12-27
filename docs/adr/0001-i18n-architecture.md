# ADR 0001: Kiến Trúc Đa Ngôn Ngữ (i18n Architecture) Cho Trendify

- **Trạng thái:** Accepted
- **Ngày:** 2026-10-04
- **Tác giả:** Senior Next.js Architect & Engineering Team
- **Phạm vi:** Toàn bộ hệ thống Trendify Client App

---

## 1. Bối Cảnh (Context)
Trendify là nền tảng kết hợp Social Media và Marketplace Buyer với mục tiêu phục vụ ~500.000 người dùng hoạt động và hàng chục nghìn kết nối đồng thời. Hệ thống yêu cầu hỗ trợ đa ngôn ngữ (ban đầu là Tiếng Việt `vi` và Tiếng Anh `en`), đảm bảo:
- **Tối ưu SEO:** Googlebot crawl và index độc lập từng ngôn ngữ cho các trang công khai (Listings, Storefront, Profiles).
- **Edge Caching:** CDN (Cloudflare/Vercel) cache HTML theo URL hiệu quả, không phân mảnh cache hit.
- **Kiến trúc mô-đun (Modular Architecture):** Không dồn toàn bộ bản dịch vào 1 file khổng lồ làm conflict Git.
- **Hiệu năng cao:** Tuân thủ Vercel React Best Practices, không nhúng toàn bộ từ điển vào Client Bundle.
- **Tương thích Next.js 16 + React 19:** Tương thích với Async Request APIs (`await params`).

---

## 2. Quyết Định (Decisions)

1. **Routing Strategy:**
   - Sử dụng **Sub-path Routing** `/[locale]/...` với `localePrefix: 'always'`. Mọi trang người dùng đều có tiền tố ngôn ngữ rõ ràng (`/vi/login`, `/en/login`).
   - Các route hạ tầng nằm ngoài `[locale]`: `src/app/api/...`, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/global-error.tsx`.

2. **Modular Domain Dictionaries:**
   - Áp dụng cấu trúc thư mục từ điển theo từng module:
     - `src/locales/`: Bản dịch dùng chung toàn app (`common.json`, `navigation.json`).
     - `src/modules/<module>/locales/`: Bản dịch riêng của từng domain (`auth/locales/`, `settings/locales/`).
   - Tại `src/config/i18n.ts`, sử dụng `getRequestConfig` của `next-intl` để nạp và gộp động theo các namespace (`common`, `auth`, `settings`).

3. **Chained Middleware Pipeline & 2 Lớp Validation:**
   - Tầng 1: `next-intl/middleware` phân giải ngôn ngữ, ghi nhận cookie `NEXT_LOCALE`, rewrite request.
   - Tầng 2: Auth Session Guard bóc tách locale prefix để kiểm tra quyền truy cập route theo `src/config/routes.ts`. Redirect nếu cần thiết tới `/${locale}/login`.
   - **2 Lớp Phòng vệ mã ngôn ngữ lạ:**
     - Lớp 1 (Middleware): Kiểm tra whitelist `['vi', 'en']`, coi ký tự lạ (như `/v`, `/e`) là pathname và redirect về `/${defaultLocale}/...`.
     - Lớp 2 (Server Layout): `src/app/[locale]/layout.tsx` kiểm tra nếu locale không hợp lệ thì gọi `notFound()`.

4. **Server-First RSC & Scoped Client Provider:**
   - 80-90% component là Server Components, dịch qua `getTranslations()` để trả về HTML tĩnh (0 byte JS client).
   - Tuyệt đối không bọc toàn bộ từ điển ở Root Layout. Với Client Component tương tác, ưu tiên truyền qua props hoặc chỉ bọc `NextIntlClientProvider` cục bộ với namespace cần thiết.

5. **Marketplace & Social Formatters:**
   - Giá tiền Marketplace khi hiển thị tiếng Anh: Giữ nguyên đơn vị VND và định dạng theo chuẩn quốc tế (`150,000 VND`).
   - Thời gian Social Media: Dùng `format.relativeTime()` của `next-intl` với timezone cố định để chống Hydration Mismatch.

---

## 3. Hệ Quả & Đánh Đổi (Consequences)
- **Tích cực:** Tối ưu hóa SEO tuyệt đối cho Marketplace, bảo vệ tốc độ tải trang (LCP/INP), cách ly module triệt để tránh xung đột code, hệ thống ổn định và bảo mật cao.
- **Đánh đổi:** Cần tái cấu trúc thư mục `src/app/` thành `src/app/[locale]/...`, các liên kết nội bộ trong ứng dụng cần chuyển sang dùng `AppLink` từ `src/utils/navigation.ts` (xem ADR 0002 §2.9, §2.11).
