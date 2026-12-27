# ADR 0005: Kiến Trúc TanStack React Query v5 (Next.js 16 + React 19 App Router)

- **Trạng thái**: Accepted
- **Ngày**: 2026-11-03
- **Liên quan**: [ADR 0003](./0003-http-client-architecture.md), [ADR 0004](./0004-auth-session-architecture.md)

---

## 1. Bối cảnh (Context)

Dự án **Trendify** (Mạng xã hội + Chợ mua sắm trực tuyến với mục tiêu ~500,000 MAU) chạy trên Next.js 16 + React 19 App Router và đã có tầng Networking chuẩn hóa (`httpClient`, `AppApiError`, `serverAdapter`, `browserAdapter`).

Ứng dụng cần một kiến trúc quản lý Server State ở phía Client bằng `@tanstack/react-query` v5 để giải quyết các bài toán đặc thù của mạng xã hội (Infinite Scroll giữ vị trí cuộn khi Back, Optimistic Updates khi Like/Follow/Bookmark, Request Deduplication giữa các Client Component), đồng thời không gây xung đột với cơ chế Server Components và `httpClient` hiện có.

---

## 2. Các Quyết Định Kiến Trúc (Decisions)

### 2.1. Phân vai Hybrid giữa Server Components và React Query
- **Server Components thuần (`await httpClient.get`)**: Dùng cho dữ liệu tĩnh theo URL, đọc 1 lần, ưu tiên SEO và Zero-Bundle-Size (không đi qua React Query để tránh nhân đôi JSON payload trong HTML).
- **React Query (`useQuery`, `useInfiniteQuery`, `useMutation`)**: Dùng cho danh sách cuộn vô tận, lọc/tìm kiếm động ở client, trạng thái chia sẻ giữa nhiều Client Component (`currentUser`, thông báo), và tương tác Optimistic UI.

### 2.2. Vòng đời `QueryClient`: Per-Request trên Server & Singleton trên Browser
- Sử dụng hàm `getQueryClient()` kiểm tra qua `isServer` (từ `@tanstack/react-query`):
  - **Trên Server (`isServer === true`)**: Bọc `makeQueryClient()` trong `React.cache()` để các Server Component trong cùng 1 HTTP request dùng chung 1 instance, và tự động giải phóng sau khi request kết thúc (tránh rò rỉ dữ liệu giữa các user).
  - **Trên Browser (`isServer === false`)**: Giữ biến singleton `browserQueryClient` ở cấp module. Hàm `clearClientSessionState()` trong `src/networking/adapters/browser.ts` gọi trực tiếp `getQueryClient().clear()` khi hết hạn phiên (`401`).

### 2.3. Cấu hình `defaultOptions` & Chống nhân bản Retry
- **`queries.retry: false` & `mutations.retry: false`**: Giao toàn quyền retry cho tầng `httpClient` (`src/networking/http.ts`) để tránh hiện tượng nhân bản số lần retry (`(1 + 2) * (1 + 3) = 12 requests` khi gặp lỗi `500`).
- **`queries.staleTime: 60_000` (1 phút)**: Ngăn chặn gọi API kép ngay sau khi SSR Hydrate.
- **`queries.gcTime: 300_000` (5 phút)**: Giữ cache trong RAM 5 phút để hỗ trợ nút Back tức thì.
- **`queries.refetchOnWindowFocus: false`**: Tắt mặc định toàn cục để giảm tải server; chỉ bật cục bộ ở các query cần thiết.

### 2.4. Server Prefetching, Hydration & React 19 Streaming
- Cấu hình `defaultOptions.dehydrate.shouldDehydrateQuery`:
  ```ts
  shouldDehydrateQuery: (query) =>
    defaultShouldDehydrateQuery(query) || query.state.status === "pending"
  ```
  Cho phép Server Component chọn `await queryClient.prefetchQuery(...)` (chờ dữ liệu cho SEO) hoặc `void queryClient.prefetchQuery(...)` (stream Promise đang chạy xuống Client Component mà không chặn TTFB).
- Cung cấp Server Component `<HydrateClient>` bọc sẵn `dehydrate(getQueryClient())` và `<HydrationBoundary>`.

### 2.5. Query / Mutation Factory (`services/query.ts`)
- Mặc định mỗi module gom `<MODULE>_QUERY_KEYS`, `<MODULE>_MUTATION_KEYS`, `<module>Queries` (`queryOptions()` / `infiniteQueryOptions()`) và `<module>Mutations` (`mutationOptions()`) chung tại **1 file `src/modules/<module>/services/query.ts`** (tạo bộ ba chuẩn mực `api.ts` + `query.ts` + `schema.ts`). Chỉ khi file vượt giới hạn `250 dòng` mới tách thành `queries.ts` và `mutations.ts`.
- Gọi trực tiếp qua `useAppQuery` / `useAppInfiniteQuery` / `useAppMutation` ở Component thay vì đẻ custom hook lẻ cho từng API trong `hooks/`.

### 2.6. Global Error Handling & TypeScript `Register`
- Khai báo `declare module "@tanstack/react-query" { interface Register { defaultError: AppApiError; queryMeta: IQueryMeta; mutationMeta: IQueryMeta } }`.
- Trong `QueryCache.onError` và `MutationCache.onError`: bỏ qua lỗi `401` (`isUnauthorizedError(error)`) vì `browserAdapter` đã xử lý hết hạn phiên, và kiểm tra `!meta?.skipGlobalError` cho các lỗi còn lại.

---

## 3. Hệ quả (Consequences)
- **Tích cực**: Không bị rò rỉ cache trên Server, không bị bão retry x12, hỗ trợ Streaming `<Suspense>` của React 19, và 100% type-safe với `AppApiError`.
- **Ràng buộc**: Dev cần tuân thủ quy tắc đặt Query/Mutation Keys & Options trong `src/modules/<module>/services/query.ts`.
