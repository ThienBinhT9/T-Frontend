# Wayfinder Map: TanStack React Query v5 Architecture (`react-query-architecture`)

- **Effort Slug**: `react-query-architecture`
- **Workflow**: [`.agents/workflows/epic-flow.md`](../../../.agents/workflows/epic-flow.md)
- **ADR**: [`docs/adr/0005-react-query-architecture.md`](../../../docs/adr/0005-react-query-architecture.md)
- **Trạng thái**: ✅ Phase 1 Completed — Toàn bộ 5 Decisions đã chốt (Chờ duyệt tại Approval Gate 1)

---

## 1. Destination (Đích Đến Cuối Cùng)

Xây dựng kiến trúc quản lý Server State toàn diện bằng `@tanstack/react-query` v5 cho **Trendify** (Next.js 16 + React 19 App Router), tích hợp liền mạch với tầng Networking (`httpClient`, `AppApiError`, `serverAdapter`, `browserAdapter`):
1. **`QueryClient` Lifecycle (`src/lib/query-client.ts`)**: Cô lập per-request trên Server bằng `React.cache()` (chống rò rỉ dữ liệu chéo giữa các user) và Singleton trên Browser (`getQueryClient()`), kết nối trực tiếp vào `clearClientSessionState()` trong `src/networking/adapters/browser.ts`.
2. **`defaultOptions` & Chống nhân bản Retry**: Đặt `retry: false` ở React Query (để `httpClient` độc quyền xử lý retry Exponential Backoff), `staleTime: 60s` (`1 phút`), `gcTime: 5m` (`5 phút`), `refetchOnWindowFocus: false`.
3. **`<QueryProvider>` & `<HydrateClient>` (`src/providers/QueryProvider.tsx`)**: Bọc ở Root Layout (`src/app/[locale]/layout.tsx`), cấu hình `shouldDehydrateQuery` hỗ trợ cả `await prefetchQuery` (SEO) lẫn Non-blocking Streaming (`status === "pending"`) với React 19 `<Suspense>`.
4. **Query Key Factory & `queryOptions()` Pattern**: Chuẩn hóa tại `src/modules/<module>/services/queries.ts` (khởi đầu với `src/modules/auth/services/queries.ts` và `AUTH_ENDPOINTS.ME`), dùng chung cho cả Server Component, Client Hook và thao tác Cache.
5. **Global Error Handling & TypeScript `Register`**: Đăng ký `defaultError: AppApiError` và `IQueryMeta` (`skipGlobalError?: boolean`), đồng bộ `QueryCache` / `MutationCache` bỏ qua `401` để tránh xử lý kép với `browserAdapter`.

---

## 2. Danh Sách Decision Tickets (5/5 Resolved)

| ID | Chủ đề quyết định | Quyết định đã chốt | File | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| **01** | Vòng đời `QueryClient` & Kết nối `clearClientSessionState()` | Phương án A: `getQueryClient()` (`isServer` + `React.cache` trên Server, Singleton trên Browser) | [01-decision-query-client-lifecycle.md](./01-decision-query-client-lifecycle.md) | ✅ Resolved |
| **02** | `defaultOptions` & Chống nhân bản Retry với `httpClient` | Phương án A: `retry: false` ở React Query, `staleTime: 60s`, `gcTime: 5m`, `refetchOnWindowFocus: false` | [02-decision-default-options-and-retry.md](./02-decision-default-options-and-retry.md) | ✅ Resolved |
| **03** | Server Prefetching, Hydration & React 19 Streaming | Phương án A: `shouldDehydrateQuery` hỗ trợ cả `success` & `pending` + `<HydrateClient>` helper | [03-decision-hydration-and-streaming.md](./03-decision-hydration-and-streaming.md) | ✅ Resolved |
| **04** | Chuẩn hóa Query Key Factory & `queryOptions()` | Phương án A: Đặt `<MODULE>_QUERY_KEYS` & `queryOptions()` tại `src/modules/<module>/services/queries.ts` | [04-decision-query-keys-and-module-structure.md](./04-decision-query-keys-and-module-structure.md) | ✅ Resolved |
| **05** | Global Error Handling với `AppApiError` & `401` | Phương án A: Đăng ký `Register { defaultError: AppApiError }` + `QueryCache`/`MutationCache` bỏ qua `401` + `getQueryClient().clear()` trong `browser.ts` | [05-decision-error-handling-integration.md](./05-decision-error-handling-integration.md) | ✅ Resolved |

---

## 3. Fog of War (Vùng Chưa Xác Định)
- ✅ **Fog Cleared (0 vùng mù):** Toàn bộ 5 quyết định kiến trúc đã được làm rõ và thống nhất 100%.
