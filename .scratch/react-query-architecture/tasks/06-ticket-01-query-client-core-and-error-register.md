# Ticket 01: `QueryClient` Core, Global `AppApiError` Register & Kết Nối `browserAdapter`

- **Trạng thái**: ⏳ Pending
- **Blocked by**: None
- **Blocks**: Ticket 02, Ticket 03, Ticket 04
- **Effort**: Small-Medium

## 1. Mục tiêu
Xây dựng lõi `src/lib/query-client.ts` quản lý vòng đời `QueryClient` (Server per-request qua `React.cache` vs Browser Singleton), cấu hình `defaultOptions` (`retry: false`, `staleTime: 60s`, `gcTime: 5m`, `shouldDehydrateQuery`), đăng ký kiểu lỗi mặc định `AppApiError`, và nối `getQueryClient().clear()` vào `clearClientSessionState()` trong `src/networking/adapters/browser.ts`.

## 2. Việc cần làm
1. **Tạo `src/lib/query-client.ts`**:
   - Khai báo `QUERY_CACHE_CONFIG` (`STALE_TIME_MS = 60_000`, `GC_TIME_MS = 300_000`).
   - Khai báo `IQueryMeta` (`skipGlobalError?: boolean`) và `declare module "@tanstack/react-query" { interface Register { defaultError: AppApiError; queryMeta: IQueryMeta; mutationMeta: IQueryMeta } }`.
   - Viết `makeQueryClient()` với `QueryCache`, `MutationCache` (bỏ qua lỗi `401` qua `isUnauthorizedError` hoặc khi `meta?.skipGlobalError === true`) và `defaultOptions`.
   - Viết `getQueryClient()` sử dụng `isServer` + `React.cache(makeQueryClient)` trên Server và biến singleton `browserQueryClient` trên Browser.
2. **Cập nhật `src/networking/adapters/browser.ts`**:
   - Trong `clearClientSessionState()`, gọi `getQueryClient().clear()` để xóa toàn bộ cache của phiên cũ khi hết hạn phiên (`401`).
3. **Unit Tests**:
   - Tạo `tests/lib/query-client.test.ts` và cập nhật `tests/networking/adapters/browser.test.ts`.

## 3. Tiêu chí nghiệm thu
- [ ] `getQueryClient()` trả về đúng singleton trên Browser và tạo mới theo request trên Server.
- [ ] `defaultOptions` đặt `retry: false`, `staleTime: 60_000`, `gcTime: 300_000`, `refetchOnWindowFocus: false`, và `shouldDehydrateQuery` trả `true` cho cả `success` lẫn `pending`.
- [ ] Khi `handleSessionExpired()` chạy trên Browser, toàn bộ dữ liệu trong `getQueryClient()` bị xóa sạch.
- [ ] `tsc --noEmit` = 0 lỗi; unit tests pass.
