# Verification Checklist: TanStack React Query v5 Architecture (`react-query-architecture`)

## Phần A: Đã Kiểm Thử Tự Động (Automated Verification — Agent Verified)

- [x] **TypeScript Strict Type-Check (`./node_modules/.bin/tsc --noEmit`)**: `0 errors` (Kiểm chứng `src/types/global.d.ts`, `src/config/query.ts`, `src/providers/`, `src/hooks/useApp*.ts`).
- [x] **ESLint Governance (`./node_modules/.bin/eslint`)**: `0 errors` trên toàn bộ mã nguồn.
- [x] **Unit Tests — QueryClient Config (`tests/config/query.test.ts`)**:
  - Kiểm chứng `staleTime` (60s), `gcTime` (5m), `retry: false`, `refetchOnWindowFocus: false`.
  - Kiểm chứng `shouldDehydrateQuery` dehydrate cả query ở trạng thái `success` lẫn `pending` (React 19 Streaming).
  - Kiểm chứng Browser Singleton `getQueryClient()` và `resetBrowserQueryClient()`.
- [x] **Unit Tests — Browser Adapter 401 Cache Wipe (`tests/networking/adapters/browser.test.ts`)**:
  - Kiểm chứng `handleSessionExpired()` gọi `getQueryClient().clear()` xóa sạch dữ liệu nhạy cảm khỏi bộ nhớ.
- [x] **Unit Tests — Providers (`tests/providers/QueryProvider.test.tsx`)**:
  - Kiểm chứng `<QueryProvider>` và `<HydrateQueryProvider>` truyền dữ liệu đã prefetch xuống Client mà không gây refetch trùng lặp.
- [x] **Unit Tests — Custom Hooks (`tests/hooks/use-app-query.test.tsx`)**:
  - Kiểm chứng `useAppQuery` với `select` transform dữ liệu.
  - Kiểm chứng `useAppMutation` kích hoạt `withAppProcessFunc` khi bật `useAppProcessing: true`.
- [x] **End-to-End Integration Test (`tests/integration/react-query-hydration.test.tsx`)**:
  - Kiểm chứng trọn vẹn chu trình: Server Prefetch $\rightarrow$ Dehydrate $\rightarrow$ Client Hydrate vào `useAppQuery` (0 duplicate network calls) $\rightarrow$ `401` Session Expired xóa trắng cache.

---

## Phần B: Cần Kiểm Thử Thủ Công (Manual Verification — User To Verify)

- [ ] **1. Kiểm tra khởi chạy ứng dụng (`yarn dev`)**:
  - Mở `http://localhost:3000/vi` và kiểm tra Console trình duyệt không có bất kỳ lỗi hydration hay cảnh báo nào từ `<QueryProvider>` trong `src/app/[locale]/layout.tsx`.
- [ ] **2. Kiểm tra trải nghiệm `useAppProcessing` trên UI thực tế**:
  - Khi tích hợp form đầu tiên (ví dụ Login/Register) với `useAppMutation({ useAppProcessing: true, ... })`, xác nhận overlay `<Progressing />` hiển thị và ẩn đi mượt mà khi API hoàn tất.
