# Ticket 03: Tích Hợp Smart Global Error Toast Vào React Query (`src/config/query.ts`)

- **Status**: Pending
- **Blocked by**: Ticket 01, Ticket 02
- **Output Location**: `src/types/global.d.ts`, `src/config/query.ts`, `tests/config/query.test.ts`

---

## 1. Mục Tiêu (Vertical Slice)
Kết nối `appToast.apiError` vào `QueryCache.onError` và `MutationCache.onError` trong `src/config/query.ts` theo quy tắc Smart Global Error Toast đã chốt.

## 2. Phạm Vi Thay Đổi
1. **Types (`src/types/global.d.ts`)**:
   - Thêm `showErrorToast?: boolean` vào `IQueryMeta`.
2. **React Query Config (`src/config/query.ts`)**:
   - Trong `MutationCache.onError`: Nếu không phải lỗi `401` (`isUnauthorizedError`) và không có `mutation.meta?.skipGlobalError`, tự động gọi `appToast.apiError(error)`.
   - Trong `QueryCache.onError`: Nếu không phải lỗi `401` và không có `query.meta?.skipGlobalError`, tự động gọi `appToast.apiError(error)` khi `query.state.data !== undefined` (Background Refetch bị lỗi) hoặc khi `query.meta?.showErrorToast === true`.
3. **Integration Tests (`tests/config/query.test.ts`)**:
   - Kiểm thử các kịch bản bắn/bỏ qua Toast lỗi ở `QueryCache` và `MutationCache`.
