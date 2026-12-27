# Next.js 16 Rendering, Hydration Safety & Web Performance

Quy chuẩn phân tách Server/Client Components, chống Hydration Mismatch, tối ưu hình ảnh/upload và bảo đảm chỉ số Core Web Vitals (`LCP`, `CLS`) cho dự án Trendify (~500,000 MAU).
Tham chiếu: `node_modules/next/dist/docs/`, `eslint.config.mjs`, `.agents/skills/vercel-react-best-practices/SKILL.md` và `src/constants/upload.ts`.

---

## 1. API Bất Đồng Bộ Của Next.js 16 & Tra Cứu Tài Liệu Chuẩn

- Trong Next.js 16.3+, toàn bộ `params`, `searchParams`, `cookies()` và `headers()` đều là **Async Promises** (bắt buộc `await`), và `src/proxy.ts` đảm nhiệm vai trò Edge/Server Proxy thay thế quy ước middleware cũ.
- Khi sử dụng API mới về caching, dynamic IO hay metadata của Next.js 16, luôn tra cứu trực tiếp trong `node_modules/next/dist/docs/` trước khi viết code.

---

## 2. Ranh Giới Server Component (RSC) vs `"use client"` Ở Lá & Chống Waterfall

1. **Mặc định 100% là Server Component (`0KB` Client JS):**
   - Toàn bộ Pages (`@<module>/pages/*`), Layouts, khung bố cục, danh sách tĩnh và `<Text />` đều giữ ở dạng RSC.
2. **Đẩy `"use client"` xuống tận Node Lá (Leaf Interactive Islands):**
   - Chỉ khai báo `"use client"` ở component lá nhỏ nhất thực sự cần `useState`, `useEffect`, event handlers (`onClick`, `onChange`), React Query hooks hoặc Zustand selectors.
   - Truyền Server Components vào bên trong Client Components thông qua `children` / `slots` thay vì gắn `"use client"` lên component bao ngoài.
   - Quy chuẩn khai báo `"use server"` Actions đặt tại `services/actions.ts` tuân theo [networking-and-query.md](./networking-and-query.md).
3. **Triệt tiêu RSC & Network Waterfall:**
   - Khởi chạy song song các truy vấn độc lập trên Server bằng `Promise.all([...])` và bọc `<Suspense fallback={<Skeleton />}>` cho từng phân vùng dữ liệu chậm để stream HTML tức thì.

---

## 3. Chống Hydration Mismatch Ở 3 Vùng Nhạy Cảm (ESLint Enforced)

1. **Theme (`Light / Dark / System`):**
   - Đã được đồng bộ trước frame vẽ đầu tiên qua `<ThemeScript />` (Zero FOUC). Trên Client chỉ đọc/đổi giao diện qua `useTheme()` (`@/hooks/useTheme`).
2. **Responsive Breakpoints (`Mobile / Tablet / Desktop`):**
   - **CẤM** gọi `window.innerWidth`, `window.outerWidth`, `window.matchMedia` hoặc `window.addEventListener("resize", ...)` ở tầng tính năng (ESLint chặn cứng).
   - Ưu tiên số 1: Dùng CSS Tailwind responsive classes (`sm:`, `md:`, `lg:`). Khi bắt buộc rẽ nhánh cây JSX trên Client, dùng `<ViewportGate />` hoặc `useBreakpoint` / `useResponsiveValue` (`@/hooks/useBreakpoints`).
3. **Persisted Store & Dữ Liệu Phụ Thuộc Múi Giờ/Ngôn Ngữ:**
   - **CẤM** đọc/ghi trực tiếp `localStorage` / `sessionStorage` trong `src/app/**` và `src/modules/**` — bắt buộc đi qua `createPersistedStore` + cổng `useStoreHydrated(...)` theo [state-management.md](./state-management.md).
   - Không gọi `new Date().toLocaleDateString()` trần gây lệch múi giờ Server/Client; dùng formatter đồng bộ của `next-intl` theo [routing-and-i18n.md](./routing-and-i18n.md).

---

## 4. Hình Ảnh, Media Upload & Core Web Vitals (`LCP < 2.5s`, `CLS < 0.1`)

1. **Tối ưu Hình ảnh bắt buộc qua `next/image`:**
   - **CẤM** dùng thẻ `<img>` trần cho ảnh sản phẩm, bài đăng hay avatar trong `src/modules/**` và `src/components/**`.
   - Luôn khai báo rõ `width`/`height` (hoặc `fill` đặt trong khung cha cố định `aspect-*`) kèm thuộc tính `sizes` sát kích thước hiển thị thực tế để ngăn giật khung trang (`CLS < 0.1`).
   - Ảnh đầu màn hình quyết định `LCP` (Hero banner hoặc bài Post/Listing đầu tiên trên màn hình) phải gắn `priority` (hoặc `preload`) và **tuyệt đối không** gắn `loading="lazy"`.
2. **Kiểm soát Tải lên Tập tin (`UPLOAD_LIMITS`):**
   - Mọi tính năng chọn/upload ảnh, video hoặc tài liệu từ phía người dùng phải đối chiếu dung lượng tối đa với `UPLOAD_LIMITS` tại `src/constants/upload.ts` (`MAX_IMAGE_SIZE_MB`, `MAX_VIDEO_SIZE_MB`, `MAX_DOCUMENT_SIZE_MB`) và kiểm tra định dạng MIME hợp lệ ngay trước khi mở kết nối tải lên.
