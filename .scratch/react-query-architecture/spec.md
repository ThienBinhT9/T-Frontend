# Technical Specification: TanStack React Query v5 Architecture (`react-query-architecture`)

- **Effort Slug**: `react-query-architecture`
- **Workflow**: [`.agents/workflows/epic-flow.md`](../../.agents/workflows/epic-flow.md)
- **ADR**: [`docs/adr/0005-react-query-architecture.md`](../../docs/adr/0005-react-query-architecture.md)
- **Wayfinder Map**: [`tasks/00-map.md`](./tasks/00-map.md)
- **Ngày tạo**: 2026-11-07

---

## 1. Problem Statement (Vấn Đề Cần Giải Quyết)

Dự án **Trendify** (Next.js 16 + React 19 App Router) đã hoàn thiện tầng Networking (`httpClient`, `AppApiError`, `serverAdapter`, `browserAdapter`, `proxy.ts`), nhưng chưa có tầng quản lý **Server State & Client Cache** bằng `@tanstack/react-query` v5. Nếu thiếu kiến trúc chuẩn hóa ngay từ đầu, ứng dụng sẽ gặp 5 rủi ro nghiêm trọng:
1. **Cross-Request Data Leak trên Server**: Khởi tạo `QueryClient` sai cách trên Node.js làm rò rỉ dữ liệu cache của User A sang User B.
2. **Không xóa được Cache khi hết hạn phiên (`401`)**: Hàm `clearClientSessionState()` trong `src/networking/adapters/browser.ts` hiện đang để `// TODO` vì chưa có cơ chế truy cập `QueryClient` singleton ngoài React Tree.
3. **Bão Retry x12 (Retry Multiplication Storm) & Gọi API kép sau SSR**: Mặc định `retry: 3` của React Query nhân với `DEFAULT_RETRY_COUNT = 2` của `httpClient` tạo ra 12 requests cho 1 lỗi `500`; đồng thời `staleTime: 0` khiến trình duyệt tự động gọi lại API ngay sau khi nhận dữ liệu từ Server Component.
4. **Lệch `queryKey` giữa Server và Client**: Không có chuẩn `queryOptions()` dùng chung khiến lệnh `prefetchQuery` trên Server Component và `useQuery` trên Client Component dễ bị lệch key, làm hỏng Hydration.
5. **Mất kiểu lỗi `AppApiError`**: Mặc định `error` của React Query là `Error` thường, không truy cập trực tiếp được `error.code`, `error.status`, `error.fieldErrors`, `error.requestId`.

---

## 2. Solution (Giải Pháp Tổng Thể)

Thiết lập kiến trúc `@tanstack/react-query` v5 toàn diện, gọn nhẹ và đồng bộ 100% với `httpClient`:
1. **`getQueryClient()` (`src/lib/query-client.ts`)**: Dùng `React.cache(makeQueryClient)` trên Server (cô lập per-request) và Singleton `browserQueryClient` trên Browser; nối `getQueryClient().clear()` vào `clearClientSessionState()` trong `src/networking/adapters/browser.ts`.
2. **`defaultOptions` tối ưu**: Đặt `retry: false` (nhường toàn quyền retry cho `httpClient`), `staleTime: 60_000` (1 phút), `gcTime: 300_000` (5 phút), `refetchOnWindowFocus: false`, và `shouldDehydrateQuery` hỗ trợ cả `success` lẫn `pending` (React 19 Streaming).
3. **Global `AppApiError` Registration & Cache Error Hooks**: Khai báo `declare module "@tanstack/react-query" { interface Register { defaultError: AppApiError; ... } }` và cấu hình `QueryCache` / `MutationCache` bỏ qua `401` (tránh xử lý lặp với `browserAdapter`).
4. **`<QueryProvider>` & `<HydrateClient>` (`src/providers/`)**: Bọc `<QueryProvider>` ở Root Layout (`src/app/[locale]/layout.tsx`) và cung cấp Server Component `<HydrateClient>` giúp truyền dữ liệu từ Server Component xuống Client Component chỉ bằng 1 thẻ bọc.
5. **Query Key Factory & `queryOptions()` Mẫu tại `src/modules/auth/`**: Xây dựng `AUTH_QUERY_KEYS`, `authQueries.me()` (`src/modules/auth/services/queries.ts`) và hook `useCurrentUser()` (`src/modules/auth/hooks/useCurrentUser.ts`) làm khuôn mẫu chuẩn cho mọi module tiếp theo.

---

## 3. User Stories

- **US-01 (Bảo mật & Cô lập dữ liệu)**: Là người dùng Trendify, khi tôi truy cập ứng dụng đồng thời cùng hàng nghìn người dùng khác, dữ liệu cá nhân được prefetch trên Server của tôi tuyệt đối không bao giờ bị lẫn sang phiên của người khác, và tự động được xóa sạch khỏi RAM trình duyệt ngay khi tôi đăng xuất hoặc hết hạn phiên (`401`).
- **US-02 (Trải nghiệm mượt mà & Tốc độ)**: Là người dùng Trendify, khi tôi mở trang có dữ liệu prefetch từ Server hoặc bấm chuyển qua lại giữa các trang trong vòng 1 phút, giao diện hiển thị tức thì từ cache mà không bị gọi lại API dư thừa hay bắn bão request khi mạng chập chờn.
- **US-03 (Developer Experience)**: Là lập trình viên Trendify, tôi có thể dùng chung `authQueries.me()` cho cả `prefetchQuery` ở Server Component lẫn `useQuery` ở Client Component, và khi chấm `error.` luôn có sẵn gợi ý `AppApiError` (`code`, `status`, `fieldErrors`, `requestId`) mà không cần ép kiểu thủ công.

---

## 4. Implementation Decisions

### 4.1. Module Dependency Map

```mermaid
flowchart TD
  Networking["src/networking (httpClient, AppApiError, browserAdapter)"]
  QueryClientLib["src/lib/query-client.ts (makeQueryClient, getQueryClient, Register)"]
  Providers["src/providers/ (QueryProvider.tsx, HydrateClient.tsx)"]
  RootLayout["src/app/[locale]/layout.tsx"]
  AuthModule["src/modules/auth/ (services/api.ts, services/queries.ts, hooks/useCurrentUser.ts)"]

  QueryClientLib --> Networking
  Networking -.->|"clearClientSessionState() calls getQueryClient().clear()"| QueryClientLib
  Providers --> QueryClientLib
  RootLayout --> Providers
  AuthModule --> Networking
  AuthModule --> QueryClientLib
```

### 4.2. Shared Constants, Types & Module Augmentation (`src/lib/query-client.ts`)

- **Hằng số cấu hình Cache (`QUERY_CACHE_CONFIG`)**:
  - `STALE_TIME_MS = 60 * 1000` (1 phút)
  - `GC_TIME_MS = 5 * 60 * 1000` (5 phút)
- **TypeScript Augmentation**:
  ```ts
  export interface IQueryMeta extends Record<string, unknown> {
    skipGlobalError?: boolean;
  }

  declare module "@tanstack/react-query" {
    interface Register {
      defaultError: AppApiError;
      queryMeta: IQueryMeta;
      mutationMeta: IQueryMeta;
    }
  }
  ```

### 4.3. Chi Tiết Các Thành Phần Thực Thi

1. **`src/lib/query-client.ts`**:
   - `makeQueryClient()`: Khởi tạo `QueryClient` với:
     - `queryCache: new QueryCache({ onError(error, query) { if (isUnauthorizedError(error) || query.meta?.skipGlobalError) return; } })`
     - `mutationCache: new MutationCache({ onError(error, _vars, _ctx, mutation) { if (isUnauthorizedError(error) || mutation.meta?.skipGlobalError) return; } })`
     - `defaultOptions`:
       - `queries`: `staleTime: QUERY_CACHE_CONFIG.STALE_TIME_MS`, `gcTime: QUERY_CACHE_CONFIG.GC_TIME_MS`, `retry: false`, `refetchOnWindowFocus: false`
       - `mutations`: `retry: false`
       - `dehydrate`: `shouldDehydrateQuery: (query) => defaultShouldDehydrateQuery(query) || query.state.status === "pending"`
   - `getQueryClient()`:
     - Nếu `isServer`: gọi hàm `getServerQueryClient = cache(makeQueryClient)` (từ `react`).
     - Nếu `!isServer`: khởi tạo và trả về `browserQueryClient` singleton.
   - `resetBrowserQueryClient()` (helper phục vụ dọn dẹp hoặc test).

2. **`src/networking/adapters/browser.ts`**:
   - Trong `clearClientSessionState()`: gọi `getQueryClient().clear()` để xóa toàn bộ cache của phiên cũ ngay khi `handleSessionExpired` được kích hoạt.

3. **`src/providers/QueryProvider.tsx` & `src/providers/HydrateClient.tsx`**:
   - `QueryProvider.tsx` (`"use client"`): lấy `const queryClient = getQueryClient()` và bọc `<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>`.
   - `HydrateClient.tsx` (Server Component): nhận `{ children: React.ReactNode }`, lấy `const queryClient = getQueryClient()`, và trả về `<HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>`.
   - Cập nhật `src/app/[locale]/layout.tsx`: bọc `<QueryProvider>` bên trong `<NextIntlClientProvider>`.

4. **`src/modules/auth/` (Khuôn mẫu Query Key Factory & `queryOptions()`)**:
   - `src/modules/auth/constants/endpoints.ts`: thêm `ME: "/auth/me"`.
   - `src/modules/auth/services/api.ts`: thêm `getMe: () => httpClient.get<IUser>(AUTH_ENDPOINTS.ME)`.
   - `src/modules/auth/services/queries.ts`:
     - `AUTH_QUERY_KEYS = { all: ["auth"] as const, me: () => [...AUTH_QUERY_KEYS.all, "me"] as const }`.
     - `authQueries = { me: () => queryOptions({ queryKey: AUTH_QUERY_KEYS.me(), queryFn: async () => (await authApi.getMe()).data }) }`.
   - `src/modules/auth/hooks/useCurrentUser.ts` (`"use client"`):
     - `useCurrentUser(options?: { enabled?: boolean })`: bọc `useQuery({ ...authQueries.me(), ...options })`.

### 4.4. Decisions Reference
- [Decision 01](./tasks/01-decision-query-client-lifecycle.md) · [Decision 02](./tasks/02-decision-default-options-and-retry.md) · [Decision 03](./tasks/03-decision-hydration-and-streaming.md) · [Decision 04](./tasks/04-decision-query-keys-and-module-structure.md) · [Decision 05](./tasks/05-decision-error-handling-integration.md) · [ADR 0005](../../docs/adr/0005-react-query-architecture.md)

---

## 5. Testing Decisions

Tuân thủ `.agents/rules/testing.md` (mirror cấu trúc `src/` trong `tests/`):

| Seam | File Test | Nội dung kiểm chứng |
| :--- | :--- | :--- |
| `QueryClient` Core & `browserAdapter` | `tests/lib/query-client.test.ts`, `tests/networking/adapters/browser.test.ts` | - Singleton trên Browser vs cô lập trên Server.<br>- `defaultOptions` (`retry: false`, `staleTime: 60s`, `gcTime: 5m`, `shouldDehydrateQuery` nhận cả `pending`).<br>- `handleSessionExpired` gọi `getQueryClient().clear()` xóa sạch cache. |
| `<QueryProvider>` & `<HydrateClient>` | `tests/providers/query-provider.test.tsx` | - Render `<QueryProvider>` cung cấp `QueryClient` cho cây component con.<br>- `<HydrateClient>` đóng gói state từ Server `QueryClient` truyền xuống `<HydrationBoundary>`. |
| Module `@auth` Queries & Hook | `tests/modules/auth/queries.test.tsx` | - `AUTH_QUERY_KEYS` phân cấp chuẩn.<br>- `authQueries.me()` gọi `authApi.getMe()` và trả ra `IUser`.<br>- `error` trả về khi API lỗi là instance của `AppApiError` (không bị retry lặp). |
| End-to-End Integration | `tests/integration/react-query-hydration.test.tsx` | - Luồng đầu-cuối: Server `prefetchQuery(authQueries.me())` → `<HydrateClient>` → Client đọc ngay `IUser` từ cache (0 lần gọi mạng thêm trên client) → Gặp `401` tự động xóa sạch cache trong `browserQueryClient`. |
