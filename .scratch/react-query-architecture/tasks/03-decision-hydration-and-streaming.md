# Decision 03: Cơ Chế Server Prefetching, Hydration & React 19 Streaming

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-11-03
- **Người chốt**: User

## 1. Quyết định
Chọn **Phương án A**:
- Trong cấu hình `defaultOptions.dehydrate` của `QueryClient`, thiết lập:
  ```ts
  shouldDehydrateQuery: (query) =>
    defaultShouldDehydrateQuery(query) || query.state.status === "pending"
  ```
  để hỗ trợ đồng thời cả 2 chế độ trên Server Component:
  1. **Blocking SSR (`await queryClient.prefetchQuery(...)`)**: Chờ dữ liệu hoàn tất trên Server để render HTML đầy đủ phục vụ SEO.
  2. **Non-blocking Streaming (`void queryClient.prefetchQuery(...)`)**: Khởi chạy fetch sớm trên Server mà không chặn TTFB, tự động stream Promise đang `pending` xuống Client Component.
- Cung cấp component tiện ích `<HydrateClient>` (bọc sẵn `dehydrate(getQueryClient())` và `<HydrationBoundary>`) để giảm boilerplate trên các Server Component.

## 2. Lý do
- Tuân thủ quy tắc `async-suspense-boundaries` và `async-api-routes` của `vercel-react-best-practices` (Start promises early, await late).
- Giúp code ở các trang Server Component ngắn gọn, sạch sẽ và đồng nhất.
