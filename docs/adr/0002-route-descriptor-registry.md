# ADR 0002: Route Descriptor Registry Làm Nguồn Sự Thật Duy Nhất Cho Routing

- **Trạng thái:** Accepted
- **Ngày:** 2026-10-13
- **Phạm vi:** Toàn bộ routing của Trendify Client App (`src/app/[locale]/**`)

---

## 1. Bối Cảnh

Trendify hướng tới ~30 dev, ~500k user và vài trăm route. Hiện có 3 nơi "biết" về route không đồng bộ: filesystem `src/app`, `ROUTES` (string phẳng) và `ROUTER_ACCESS` (proxy). Proxy dùng prefix-match nên không xử lý dynamic segment; route mới dễ quên khai báo access.

## 2. Quyết Định

1. Mỗi route là một **Route Descriptor** khai báo qua `defineRoute({ path, access, searchParams?, seo?, legacyPaths? })` — đúng 5 field, chỉ chứa thứ ≥ 2 hệ thống cùng đọc. Descriptor cung cấp `build({ params?, searchParams?, hash? })` — 1 object tường minh: `params` bắt buộc khi path có `[param]` (không tồn tại nếu không có), `searchParams`/`hash` tùy chọn; route không có param gọi `build()`. Thông tin chỉ 1 hệ thống dùng nằm trong bảng hằng số ở `src/utils/routes` (`PATH_REWRITES`, `MODAL_ROUTES`).
2. Pattern dùng cú pháp filesystem của Next.js: `[param]`. Kiểu params được **suy ra từ pattern** bằng template literal types.
3. Mỗi module sở hữu `src/modules/<module>/routes.ts`. `src/config/routes.ts` chỉ aggregate thành `APP_ROUTES` (theo module) và `ROUTE_LIST` (mảng phẳng).
4. `proxy.ts` resolve access bằng matcher compile một lần từ `ROUTE_LIST`, static ưu tiên trước dynamic, match trên **path nội bộ sau rewrite** (xem ADR 0004 §2.5).
5. Contract test 2 chiều bắt buộc trong CI: mọi `page.tsx` dưới `src/app/[locale]` phải có descriptor và ngược lại (quy đổi qua `PATH_REWRITES`).
6. Sitemap / SEO meta sinh từ `ROUTE_LIST`.
7. **Slug tĩnh chung cho mọi locale** (không dùng `pathnames` của next-intl): `path` là 1 string canonical. SEO tiếng Việt dựa vào slug nội dung (data). Field tùy chọn `localizedPaths?` có thể bổ sung sau cho route SEO-critical mà không đổi call-site.
8. **Search params khai báo bằng Zod schema** trong descriptor (`searchParams?`). Một schema suy ra: kiểu cho `build()`, `parseSearchParams()` ở server (thin page), `useRouteSearchParams()` ở client. Giá trị không hợp lệ fallback về default qua `.catch()` — không 404, không throw. `parseSearchParams()` chuẩn hoá `string | string[]` trước khi parse.
9. **Navigation governance**: `build()` trả về branded type `TAppHref`; `src/utils/navigation.ts` (bọc next-intl) export đúng bộ API: `AppLink`, `redirect`, `permanentRedirect`, `useAppRouter`, `getPathname` — tất cả chỉ nhận `TAppHref` → string tay là lỗi `tsc`. Không export `Link`. ESLint cấm import `next/link`, `next-intl/navigation` (ngoài wrapper), và `redirect`/`permanentRedirect`/`useRouter` từ `next/navigation`. Link ngoài dùng `ExternalLink`; escape hatch `unsafeHref()`.
10. **SEO sinh từ registry**: descriptor có `seo?: { index, sitemap: "static" | "dynamic" | false }`; route `private`/`guest` bị type ép `noindex` và loại khỏi sitemap. Route động có sitemap source do module sở hữu (`defineSitemapSource`), `app/sitemap.ts` dùng `generateSitemaps` (≤ 50.000 URL/file tính cả nhân bản theo số locale, có revalidate). `routeMetadata()` sinh canonical (không query filter), hreflang + `x-default`, robots. `robots.ts` sinh từ registry.
11. **Prefetch thuộc tầng Link, không thuộc descriptor**: 1 component duy nhất `AppLink` (nhận `TAppHref`), prop `prefetch: "intent" | "viewport" | "none"`, mặc định `intent` (hover ≥ 120ms / focus / touchstart); nav chính dùng `viewport`; active state **opt-in** qua `activeMatch?: "exact" | "prefix"` (chỉ link có prop này mới subscribe `usePathname` qua child component nội bộ và gắn `aria-current`). Server render phải side-effect free; route chi tiết mở từ danh sách bắt buộc có `loading.tsx`. Nguyên tắc chung: descriptor chỉ chứa thứ mà nhiều hệ thống cùng đọc.
12. **Registry thuần**: `src/modules/*/routes.ts` chỉ được import `zod/mini` và `@/utils/routes` (ESLint enforce) vì proxy import toàn bộ `ROUTE_LIST`. Bundle size proxy được đo và cảnh báo trong CI.

## 3. Phương Án Đã Cân Nhắc

- **String constants:** đơn giản nhưng không typed params, access tách rời.
- **Next.js `typedRoutes` thuần:** chỉ là compile-time types cho `next/link`, không phủ `Link` của next-intl, không có runtime data cho proxy.
- **Codegen từ filesystem:** tự động nhất nhưng tooling cost cao so với quy mô hiện tại. Giữ làm lối thoát khi > ~300 route — không phá call-site.

## 4. Hệ Quả

- **Tích cực:** type-safe href, đổi URL ở 1 chỗ, route mới được guard ngay khi khai báo, module ownership giảm conflict, CI chặn drift.
- **Đánh đổi:** khai báo tay thêm ~1 dòng/route; bundle proxy tăng tuyến tính (vài KB ở vài trăm route).
