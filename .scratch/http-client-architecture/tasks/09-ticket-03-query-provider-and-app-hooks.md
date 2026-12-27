# Ticket 03: SSR-Safe `QueryProvider` & Bộ 3 Shared Hooks (`useAppQuery`, `useAppMutation`, `useAppInfinite`)

- **Ticket ID**: `09-ticket-03-query-provider-and-app-hooks`
- **Blocked by**: `08-ticket-02-isomorphic-http-client-and-refresh`
- **Parallel with**: `10-ticket-04-domain-services-reference-impl`
- **Blocks**: `11-ticket-05-eslint-governance-and-e2e-verification`
- **Effort**: Medium (1 Context Window)

---

## 1. Mục tiêu (Objective)
Triển khai `QueryProvider.tsx` tương thích SSR/Hydration của Next.js 16 + React 19 và hoàn thiện 3 file hooks dùng chung (`useAppQuery.ts`, `useAppMutation.ts`, `useAppInfinite.ts`) với kiểu lỗi mặc định là `AppApiError`, tích hợp sẵn cơ chế xử lý thông báo lỗi tự động (Auto-Toast), cảnh báo `429 Rate Limit`, và kích hoạt `Step-Up Auth`.

## 2. Các Layer Cắt Dọc (Vertical Slice Layers)
1. **Provider & Layout Integration Layer**:
   - Tạo `src/providers/QueryProvider.tsx`: khởi tạo `QueryClient` theo chuẩn Next.js App Router (tránh dùng biến global `QueryClient` trên Server gây rò rỉ dữ liệu giữa các requests; dùng singleton trên Browser), cấu hình `staleTime: 30_000`, tắt retry trùng lặp ở tầng React Query vì `httpClient` đã đảm nhiệm Smart Retry.
   - Tích hợp `QueryProvider` vào `src/app/[locale]/layout.tsx`.
2. **Application Data Hooks Layer (`src/hooks/`)**:
   - Hoàn thiện `src/hooks/useAppQuery.ts`: bọc `useQuery` với kiểu lỗi mặc định là `AppApiError`.
   - Hoàn thiện `src/hooks/useAppMutation.ts`: bọc `useMutation` với `AppApiError`, tự động kiểm tra lỗi trong `onError`:
     - Nếu `error.code === API_CODE.STEP_UP_REQUIRED`: gọi handler kích hoạt Step-Up Challenge.
     - Nếu không gắn `meta?.suppressErrorToast`: phát sự kiện thông báo lỗi chuẩn hóa (kèm thời gian chờ nếu là `429`).
   - Hoàn thiện `src/hooks/useAppInfinite.ts`: bọc `useInfiniteQuery` hỗ trợ chuẩn phân trang `IPaginatedResponse<TItem>` (tự động tính `getNextPageParam` từ `meta.nextCursor` hoặc `meta.page < meta.totalPages`).
3. **Test Layer (Bắt buộc)**:
   - Tạo `tests/hooks/useAppQuery.test.tsx`: kiểm tra `useAppQuery` và `useAppInfinite` (tự động phân trang).
   - Tạo `tests/hooks/useAppMutation.test.tsx`: kiểm tra `useAppMutation` tự động bắt `AppApiError`, tôn trọng cờ `suppressErrorToast`, và kích hoạt `onStepUpRequired` khi gặp mã `STEP_UP_REQUIRED`.

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] `useAppQuery.ts`, `useAppMutation.ts`, `useAppInfinite.ts` và `QueryProvider.tsx` hoạt động đầy đủ, mỗi file ≤ 150 dòng.
- [ ] `npx tsc --noEmit` đạt 0 lỗi.
- [ ] `npx vitest run tests/hooks/` pass 100%.
