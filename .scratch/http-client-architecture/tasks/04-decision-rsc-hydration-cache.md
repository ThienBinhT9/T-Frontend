# Decision 04: Chiến lược Phối hợp RSC Fetching, Next.js Cache Tags & TanStack Query Hydration

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-10-14

## 1. Bối cảnh & Vấn đề
Dự án có sẵn khung 3 hooks tại `src/hooks/` (`useAppQuery.ts`, `useAppMutation.ts`, `useAppInfinite.ts`) trên nền tảng Next.js 16 (App Router) + React 19. Nếu không định nghĩa ranh giới rõ ràng cho 30 lập trình viên, sẽ xảy ra tình trạng lạm dụng `"use client"` (làm mất lợi thế SEO và tăng thời gian tải trang LCP) hoặc gọi trùng lặp API 2 lần giữa Server Component và Client Component (Double Fetching).

## 2. Các phương án đã cân nhắc
- **Option A (Selected)**: Server-First kết hợp TanStack Query Hydration (`HydrationBoundary` / `initialData`) và chuẩn hóa Query Key Factory (`services/keys.ts`).
- **Option B**: Tách rời hoàn toàn (mọi màn hình có tương tác đều chỉ fetch ở Client sau khi mount).
- **Option C**: Không dùng TanStack Query, chỉ dùng 100% Server Components + Server Actions.

## 3. Quyết định đã chọn
Chọn **Option A** với 3 quy tắc phân vai rõ ràng cho 30 lập trình viên:
1. **Trang tĩnh / Chỉ đọc & Ưu tiên SEO (Chi tiết Listing, Storefront, Trang thông tin)**:
   - Gọi trực tiếp `<module>Api.getXxx(..., { next: { revalidate, tags } })` trong **Server Component (`page.tsx`)**.
   - Không đẩy xuống TanStack Query để giữ **0 KB Client JS** cho phần hiển thị đó.
2. **Trang vừa cần SSR/SEO ngay lập tức, vừa cần tương tác động ở Client (Feed cuộn vô tận, Danh sách lọc sản phẩm, Like/Follow)**:
   - Trên Server (`page.tsx`): Prefetch trang đầu tiên và truyền xuống Client qua `<HydrationBoundary>` (hoặc `initialData`).
   - Trên Client: Sử dụng `useAppQuery` / `useAppInfinite` với cùng Query Key từ `services/keys.ts` và `staleTime` hợp lý (ví dụ 30s–60s) để **hiển thị tức thì từ HTML của Server mà không gọi trùng lại API trang 1**, sau đó tiếp quản mượt mà khi cuộn trang 2 hoặc thực hiện Optimistic Update.
3. **Dữ liệu phát sinh theo hành vi người dùng trên trình duyệt (Modal chi tiết, ô tìm kiếm autocomplete, lưu biểu mẫu)**:
   - Sử dụng trực tiếp `useAppQuery` và `useAppMutation` tại Client Component.
4. **Chuẩn hóa Query Key Factory (`src/modules/<domain>/services/keys.ts`)**:
   - Mỗi module quản lý bộ khóa cache tập trung (ví dụ: `feedKeys.all`, `feedKeys.list(params)`, `feedKeys.detail(id)`) để tránh gõ chuỗi thủ công gây lệch cache giữa các dev.
