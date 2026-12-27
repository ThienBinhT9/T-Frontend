# Decision 05: Global Error Handling (`QueryCache` / `MutationCache`), TypeScript `Register` & Phối Hợp `401`

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-11-03
- **Người chốt**: User

## 1. Quyết định
Chọn **Phương án A**:
1. **TypeScript Module Augmentation (`declare module "@tanstack/react-query"`)**:
   - Đăng ký `Register { defaultError: AppApiError; queryMeta: IQueryMeta; mutationMeta: IQueryMeta }` (`IQueryMeta = { skipGlobalError?: boolean }`) để toàn bộ `useQuery` / `useMutation` trong dự án tự động nhận diện `error` là `AppApiError`.
2. **Phối hợp xử lý `401` không trùng lặp với `httpClient` / `browserAdapter`**:
   - Trong `clearClientSessionState()` của `src/networking/adapters/browser.ts`: gọi `getQueryClient().clear()` để xoá sạch toàn bộ cache của phiên cũ ngay khi `httpClient` bắt được mã `401`.
   - Trong `QueryCache.onError` và `MutationCache.onError`:
     - Nếu `isUnauthorizedError(error)` (`401`): `return` sớm (vì `browserAdapter` đã xử lý hết hạn phiên, tránh gọi kép hoặc hiện Toast lỗi thừa lúc đang chuyển về `/login`).
     - Với các lỗi khác (như `500`, `429`, lỗi mạng): kiểm tra `!meta?.skipGlobalError` để làm điểm neo xử lý thông báo lỗi toàn cục.

## 2. Lý do
- Không gọi lặp `handleSessionExpired()` 2 lần.
- Mang lại trải nghiệm TypeScript tự động 100% với `AppApiError` cho toàn bộ các module.
