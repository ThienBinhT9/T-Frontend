# Decision 04: Chuẩn Hóa Query Key Factory & `queryOptions()` Trong Module

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-11-03
- **Người chốt**: User

## 1. Quyết định
Chọn **Phương án A**:
- Mỗi module đặt Hierarchical Query Key Factory (`<MODULE>_QUERY_KEYS`) và các định nghĩa `queryOptions()` / `infiniteQueryOptions()` tại `src/modules/<module>/services/queries.ts` (không có `"use client"`).
- Dùng chung `queries.ts` cho cả 3 ngữ cảnh:
  1. Server Component: `queryClient.prefetchQuery(authQueries.me())`
  2. Client Component: `useQuery(authQueries.me())`
  3. Thao tác Cache: `queryClient.getQueryData(authQueries.me().queryKey)` / `queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEYS.all })`

## 2. Lý do
- Đảm bảo tính đóng gói theo kiến trúc Modular (`AGENTS.md`).
- Loại bỏ hoàn toàn nguy cơ lệch `queryKey` hoặc `queryFn` giữa Server Component và Client Component.
- Tận dụng khả năng suy luận kiểu tự động (Type Inference) của `queryOptions()` trong TanStack Query v5.
